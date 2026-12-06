"""Verify native Hero WebPs and generate lossless 800 px siblings as needed."""

import argparse
from io import BytesIO
from pathlib import Path
from tempfile import NamedTemporaryFile

try:
    from PIL import Image, __version__ as pillow_version, features
except ImportError as error:
    raise SystemExit("Pillow is required. Install it with: python -m pip install Pillow==12.3.0") from error


HERO_ROOT = Path(__file__).resolve().parents[1] / "assets" / "images" / "hero-rotation"
PRODUCTS = ("after-dark", "citrus-bloom", "daily-balance", "morning-ritual")
ANGLES = ("front", "left-25", "left-45", "right-25", "right-45")
MOBILE_SIZE = 800
ENCODER_OPTIONS = {"lossless": True, "exact": True, "quality": 65, "method": 3}


def frame_pairs():
    sources = [
        HERO_ROOT / product / f"{product}-{angle}.png"
        for product in PRODUCTS
        for angle in ANGLES
    ]
    expected = set(sources)
    found = set(HERO_ROOT.rglob("*.png"))
    if found != expected:
        problems = [
            f"{label}: {', '.join(path.relative_to(HERO_ROOT).as_posix() for path in sorted(paths))}"
            for label, paths in (
                ("missing PNGs", expected - found),
                ("unexpected PNGs", found - expected),
            )
            if paths
        ]
        raise ValueError("Hero frame inventory differs from the expected set. " + ". ".join(problems))

    return [(source, source.with_suffix(".webp")) for source in sources]


def verify_webp(data, rgba, output, icc_profile):
    with Image.open(BytesIO(data)) as decoded:
        if (decoded.format != "WEBP" or getattr(decoded, "n_frames", 1) != 1
                or decoded.size != rgba.size or decoded.convert("RGBA").tobytes() != rgba.tobytes()
                or decoded.info.get("icc_profile") != icc_profile):
            raise ValueError(f"WebP does not match expected dimensions, RGBA pixels, or ICC profile: {output}")


def prepare_webp(output, rgba, icc_profile, read_existing, pending):
    if read_existing:
        data = output.read_bytes()
    else:
        with BytesIO() as stream:
            rgba.save(stream, "WEBP", icc_profile=icc_profile, **ENCODER_OPTIONS)
            data = stream.getvalue()
        pending.append((output, data))

    verify_webp(data, rgba, output, icc_profile)
    return len(data)


def write_atomically(output, data):
    temporary = None
    try:
        with NamedTemporaryFile(dir=output.parent, suffix=".tmp", delete=False) as file:
            temporary = Path(file.name)
            file.write(data)
        temporary.replace(output)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify-only", action="store_true", help="Verify existing siblings without writing files.")
    args = parser.parse_args()
    if not features.check("webp"):
        raise SystemExit("Pillow must include WebP support. Install a WebP-enabled Pillow wheel with: "
                         "python -m pip install --upgrade Pillow==12.3.0")

    rows = []
    pending = []
    expected_outputs = set()
    for source, native in frame_pairs():
        with Image.open(source) as image:
            if (image.format != "PNG" or image.mode != "RGBA"
                    or getattr(image, "n_frames", 1) != 1 or image.width != image.height):
                raise ValueError(f"Expected a square, single-frame RGBA PNG: {source}")
            rgba = image.convert("RGBA")
            icc_profile = image.info.get("icc_profile")
            expected_outputs.add(native)
            native_bytes = prepare_webp(
                native, rgba, icc_profile, args.verify_only or native.is_file(), pending,
            )
            mobile_bytes = native_bytes
            if rgba.width > MOBILE_SIZE:
                mobile = native.with_name(f"{native.stem}-{MOBILE_SIZE}.webp")
                expected_outputs.add(mobile)
                # Pillow filters RGBA in premultiplied alpha, preserving the square
                # canvas without blending hidden RGB into the package edges.
                resized = rgba.resize((MOBILE_SIZE, MOBILE_SIZE), Image.Resampling.LANCZOS)
                mobile_bytes = prepare_webp(mobile, resized, icc_profile, args.verify_only, pending)
            rows.append((
                source.relative_to(HERO_ROOT).as_posix(), rgba.width, source.stat().st_size,
                native_bytes, mobile_bytes,
            ))

    unexpected_outputs = set(HERO_ROOT.rglob("*.webp")) - expected_outputs
    if unexpected_outputs:
        names = ", ".join(path.relative_to(HERO_ROOT).as_posix() for path in sorted(unexpected_outputs))
        raise ValueError(f"Unexpected WebPs: {names}")

    # Validate the entire set before replacing any siblings.
    for output, data in pending:
        if not output.is_file() or output.read_bytes() != data:
            write_atomically(output, data)

    print(f"Pillow {pillow_version}, libwebp {features.version_module('webp')}")
    print(f"{'Source':<45} {'Native px':>9} {'PNG bytes':>12} {'Native WebP':>12} {'Mobile WebP':>12}")
    for name, width, original, native, mobile in rows:
        print(f"{name:<45} {width:>9} {original:>12,} {native:>12,} {mobile:>12,}")
    original, native, mobile = (sum(row[column] for row in rows) for column in (2, 3, 4))
    variants = sum(width > MOBILE_SIZE for _, width, *_ in rows)
    print(f"Verified {len(rows)} native frames and {variants} mobile variants against expected RGBA pixels and dimensions.")
    print(f"Totals: {original:,} PNG bytes, {native:,} native WebP bytes, {mobile:,} mobile WebP bytes.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError) as error:
        raise SystemExit(str(error)) from error
