from pathlib import Path
from datetime import datetime

import pandas as pd
import requests


PROJECT_ROOT = Path(__file__).resolve().parents[2]

REFRESH_DIR = PROJECT_ROOT / "data" / "raw" / "refresh"

GROUNDWATER_URL = (
    "https://nwdp.nwic.gov.in/dataset/"
    "8081c660-4848-4066-841a-a0757af30dda/resource/"
    "c471836e-83f8-4e02-a5a0-00c66c996843/download/"
    "gwl_tel_6_hourly_kerala_ground_water_kl_2026_2030.csv"
)

REQUIRED_COLUMNS = {
    "Station",
    "District LGD Code",
    "District",
    "Latitude",
    "Longitude",
    "Data Acquisition Time",
    "Groundwater Level Telemetry 6 Hourly (meter)"
}


def download_groundwater():

    REFRESH_DIR.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

    destination = REFRESH_DIR / (
        f"groundwater_{timestamp}.csv"
    )

    temporary = destination.with_suffix(".part")

    try:

        with requests.get(
            GROUNDWATER_URL,
            stream=True,
            timeout=(15, 120)
        ) as response:

            response.raise_for_status()

            with temporary.open("wb") as file:

                for chunk in response.iter_content(
                    chunk_size=1024 * 1024
                ):
                    file.write(chunk)

        columns = set(
            pd.read_csv(temporary, nrows=0).columns
        )

        if not REQUIRED_COLUMNS.issubset(columns):
            raise ValueError(
                "Downloaded file has an unexpected schema."
            )

        temporary.replace(destination)

        print("Groundwater download successful.")
        print("File:", destination)

        return destination

    except Exception:

        temporary.unlink(missing_ok=True)

        raise


if __name__ == "__main__":
    download_groundwater()