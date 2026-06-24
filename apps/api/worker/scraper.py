import trafilatura


class ScraperService:
    async def fetch_and_extract(self, url: str) -> str | None:
        try:
            downloaded = trafilatura.fetch_url(url)
            if not downloaded:
                return None
            text = trafilatura.extract(downloaded)
            return text
        except Exception:
            return None
