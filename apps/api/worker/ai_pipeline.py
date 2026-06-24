import json
import os

from google import genai
from tenacity import retry, stop_after_attempt, wait_exponential

from app.core.config import settings

_EXTRACTION_PROMPT = """Analyze the following text extracted from a saved item and extract structured information.

Text:
{text}

Return a JSON object with these fields:
- category: one of ["job", "recipe", "learning", "travel", "shopping", "health", "finance", "social", "work", "personal", "other"]
- intent: what the user likely wants to do with this. one of ["apply", "cook", "learn", "visit", "buy", "read", "watch", "reference", "track", "share", "other"]
- priority: one of ["low", "medium", "high"]
- summary: a 1-2 sentence summary of what this is
- tags: 3-5 relevant tags
- entities: a dictionary of entity types to lists of entities found. possible keys: companies, people, locations, technologies, topics, products
"""


class AIPipelineService:
    def __init__(self):
        api_key = settings.gemini_api_key or os.getenv("GEMINI_API_KEY")
        self.client = genai.Client(api_key=api_key) if api_key else None
        self.model = settings.gemini_model

    @retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=10))
    async def extract(self, text: str) -> dict:
        if not self.client:
            return {
                "category": "other",
                "intent": "reference",
                "priority": "low",
                "summary": None,
                "tags": [],
                "entities": {},
            }

        prompt = _EXTRACTION_PROMPT.format(text=text[:8000])

        response = self.client.models.generate_content(
            model=self.model,
            contents=prompt,
            config={
                "response_mime_type": "application/json",
                "temperature": 0.1,
            },
        )

        try:
            return json.loads(response.text)
        except (json.JSONDecodeError, AttributeError):
            return {
                "category": "other",
                "intent": "reference",
                "priority": "low",
                "summary": text[:200],
                "tags": [],
                "entities": {},
            }
