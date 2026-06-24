import io

import numpy as np
from PIL import Image

from app.core.config import settings


class OCRService:
    _instance = None

    def __init__(self):
        self.reader = None

    def _lazy_init(self):
        if self.reader is None:
            from paddleocr import PaddleOCR

            self.reader = PaddleOCR(
                lang="en",
                ocr_version="PP-OCRv6",
            )

    def extract_text(self, image_bytes: bytes) -> str:
        self._lazy_init()
        image = Image.open(io.BytesIO(image_bytes))
        img_array = np.array(image.convert("RGB"))

        result = self.reader.predict(img_array)

        text_parts = []
        for page in result:
            texts = page.get("rec_texts", [])
            text_parts.extend(texts)

        return "\n".join(text_parts)
