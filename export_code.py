
from pathlib import Path

ROOT = Path(__file__).parent
OUTPUT = ROOT / "semua_codingan.txt"

SKIP_DIRS = {
    ".git", "node_modules", "vendor", "dist", "build",
    "__pycache__", ".idea", ".next", "coverage"
}

SKIP_FILES = {
    "export_code.py",
    "semua_codingan.txt",
    "package-lock.json",
    "composer.lock",
    "yarn.lock",
    "pnpm-lock.yaml"
}

EXTENSIONS = {
    ".php", ".blade.php", ".html", ".css", ".js",
    ".jsx", ".ts", ".tsx", ".py", ".java", ".kt",
    ".sql", ".json", ".xml", ".yaml", ".yml",
    ".md", ".txt", ".vue", ".svelte",
    ".ini", ".conf", ".toml"
}

# Tambahkan nama file database atau konfigurasi lain
# di sini jika diperlukan.
EXTRA_FILES = {
    "database.sql",
    "db.sql",
    "schema.sql"
}

total = 0
skipped_large = []

def include_file(file):
    relative = file.relative_to(ROOT)

    if any(part in SKIP_DIRS for part in relative.parts[:-1]):
        return False

    if file.name in SKIP_FILES:
        return False

    # Jangan pernah ekspor file rahasia .env
    if file.name == ".env" or file.name.startswith(".env."):
        return False

    if file.name in EXTRA_FILES:
        return True

    return file.suffix.lower() in EXTENSIONS

with OUTPUT.open("w", encoding="utf-8") as output:
    output.write("PROJECT SOURCE CODE AND DATABASE\n")
    output.write(f"ROOT: {ROOT.name}\n")

    for file in sorted(ROOT.rglob("*")):
        if not file.is_file() or not include_file(file):
            continue

        if file.stat().st_size > 2_000_000:
            skipped_large.append(
                file.relative_to(ROOT).as_posix()
            )
            continue

        try:
            content = file.read_text(encoding="utf-8")
        except (UnicodeDecodeError, OSError):
            continue

        relative = file.relative_to(ROOT).as_posix()

        output.write("\n\n" + "=" * 70 + "\n")
        output.write(f"FILE: {relative}\n")
        output.write("=" * 70 + "\n\n")
        output.write(content)
        output.write("\n")

        total += 1

    output.write("\n\n" + "=" * 70 + "\n")
    output.write("EXPORT SUMMARY\n")
    output.write(f"Files included: {total}\n")
    output.write(f"Large files skipped: {len(skipped_large)}\n")

    if skipped_large:
        output.write("\nFiles skipped due to size:\n")
        for name in skipped_large:
            output.write(f"- {name}\n")

print(f"Export selesai: {total} file")
print(f"File hasil: {OUTPUT}")

if skipped_large:
    print("Beberapa file besar dilewati. Cek ringkasan di TXT.")
