"""Externalize politics reference images as actual AVIF files."""
import base64
import hashlib
import json
import os
import tempfile
from pathlib import Path

from site_image_utils import convert_to_avif, politics_reference, public_path


root = Path(__file__).resolve().parents[1]
prefix = 'data:image/webp;base64,'
written = set()


def externalize(value):
    if isinstance(value, str) and value.startswith(prefix):
        image = base64.b64decode(value[len(prefix):], validate=True)
        assert image[:4] == b'RIFF' and image[8:12] == b'WEBP'
        name = hashlib.sha256(image).hexdigest()[:24] + '.avif'
        target = public_path(politics_reference(name))
        if not target.exists():
            descriptor, temporary_name = tempfile.mkstemp(suffix='.webp')
            os.close(descriptor)
            temporary = Path(temporary_name)
            try:
                temporary.write_bytes(image)
                convert_to_avif(temporary, target, crf=30)
            finally:
                temporary.unlink(missing_ok=True)
        written.add(name)
        return politics_reference(name)
    if isinstance(value, dict):
        return {key: externalize(item) for key, item in value.items()}
    if isinstance(value, list):
        return [externalize(item) for item in value]
    return value


for path in sorted((root / 'src/data').glob('politics*.json')):
    data = externalize(json.loads(path.read_text(encoding='utf-8')))
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'Externalized {len(written)} unique images as AVIF.')