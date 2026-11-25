
import json
import os
import sys
from pathlib import Path

from openai import OpenAI

MODEL = os.getenv("OPENAI_MODEL", "gpt-6.2-astra")
API_KEY = os.getenv("OPENAI_API_KEY")

REPORT_PATH = Path(
    os.getenv("RUNNER_TEMP", "/tmp")
) / "ai-repair-report.json"


def write_report(status: str, message: str) -> None:
    report = {
        "status": status,
        "message": message,
        "model": MODEL,
    }
    REPORT_PATH.write_text(
        json.dumps(report, indent=2),
        encoding="utf-8",
    )


def main() -> int:
    if not API_KEY:
        write_report("skipped", "OPENAI_API_KEY is not configured.")
        print("AI repair skipped: API key is not configured.")
        return 0

    client = OpenAI(api_key=API_KEY)

    try:
        response = client.responses.create(
            model=MODEL,
            input=(
                "You are reviewing a software CI failure. "
                "Provide a concise root-cause analysis and "
                "safe remediation recommendations. "
                "Do not generate or apply code changes. "
                "No source code is provided in this request."
            ),
        )

        write_report("analysis_completed", response.output_text)
        print(response.output_text)
        return 0

    except Exception as exc:
        write_report("error", str(exc))
        print(f"AI analysis failed: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
