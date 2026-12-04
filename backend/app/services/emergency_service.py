import os
from pathlib import Path
from typing import Literal

import requests
from dotenv import load_dotenv


# =============================================================
# LOAD ENVIRONMENT VARIABLES
# =============================================================

BACKEND_DIR = Path(__file__).resolve().parents[2]

ENV_FILE = BACKEND_DIR / ".env"

load_dotenv(
    dotenv_path=ENV_FILE
)


# =============================================================
# ALERT TYPES
# =============================================================

AlertMethod = Literal[
    "sms",
    "call",
    "sms_and_call",
]


# =============================================================
# EMERGENCY SERVICE
# =============================================================

class EmergencyService:
    """
    Handles trusted-person emergency communication.

    Supported methods:
        - sms
        - call
        - sms_and_call

    When EXOTEL_ENABLED=false:
        Safe simulation mode.

    When EXOTEL_ENABLED=true:
        Communication is sent through Exotel.

    When EXOTEL_TRIAL_MODE=true:
        Exotel trial SMS mode is used.

        Trial mode:
            - Uses EXOSMS as sender
            - Uses Exotel's default trial message
            - Does not require an approved Sender ID
            - Does not use a custom DLT template
    """

    def __init__(self):

        # -----------------------------------------------------
        # GENERAL SETTINGS
        # -----------------------------------------------------

        self.enabled = (
            os.getenv(
                "EXOTEL_ENABLED",
                "false",
            )
            .strip()
            .lower()
            == "true"
        )

        self.trial_mode = (
            os.getenv(
                "EXOTEL_TRIAL_MODE",
                "false",
            )
            .strip()
            .lower()
            == "true"
        )

        # -----------------------------------------------------
        # EXOTEL CREDENTIALS
        # -----------------------------------------------------

        self.api_key = os.getenv(
            "EXOTEL_API_KEY"
        )

        self.api_token = os.getenv(
            "EXOTEL_API_TOKEN"
        )

        self.account_sid = os.getenv(
            "EXOTEL_ACCOUNT_SID"
        )

        # -----------------------------------------------------
        # EXOTEL SERVER
        # -----------------------------------------------------

        self.subdomain = os.getenv(
            "EXOTEL_SUBDOMAIN",
            "api.exotel.com",
        ).strip()

        # -----------------------------------------------------
        # SMS SETTINGS
        # -----------------------------------------------------

        self.sms_sender_id = os.getenv(
            "EXOTEL_SMS_SENDER_ID"
        )

        self.sms_template_id = os.getenv(
            "EXOTEL_SMS_TEMPLATE_ID"
        )

        # -----------------------------------------------------
        # CALL SETTINGS
        # -----------------------------------------------------

        self.exophone = os.getenv(
            "EXOTEL_EXOPHONE"
        )

        # -----------------------------------------------------
        # REQUEST TIMEOUT
        # -----------------------------------------------------

        try:

            self.timeout_seconds = int(
                os.getenv(
                    "EXOTEL_TIMEOUT_SECONDS",
                    "15",
                )
            )

        except ValueError:

            self.timeout_seconds = 15

        # -----------------------------------------------------
        # STARTUP INFORMATION
        # -----------------------------------------------------

        print(
            "DriveGuard Exotel enabled:",
            self.enabled,
        )

        print(
            "DriveGuard Exotel trial mode:",
            self.trial_mode,
        )

        print(
            "DriveGuard .env path:",
            ENV_FILE,
        )

        print(
            "DriveGuard Exotel subdomain:",
            self.subdomain,
        )

        print(
            "DriveGuard SMS sender configured:",
            bool(self.sms_sender_id),
        )

        print(
            "DriveGuard SMS template configured:",
            bool(self.sms_template_id),
        )


    # =========================================================
    # CONFIGURATION
    # =========================================================

    @staticmethod
    def _is_placeholder(
        value: str | None,
    ) -> bool:

        if not value:
            return True

        cleaned = value.strip()

        if not cleaned:
            return True

        placeholder_values = {
            "YOUR_API_KEY",
            "YOUR_API_TOKEN",
            "YOUR_ACCOUNT_SID",
            "YOUR_EXOPHONE",
            "YOUR_APPROVED_SENDER_ID",
            "YOUR_DLT_TEMPLATE_ID",
            "YOUR_REAL_API_KEY",
            "YOUR_REAL_API_TOKEN",
            "YOUR_REAL_ACCOUNT_SID",
            "YOUR_REAL_EXOPHONE",
        }

        return cleaned in placeholder_values


    def _configuration_complete(
        self,
    ) -> bool:

        required = [
            self.api_key,
            self.api_token,
            self.account_sid,
        ]

        return all(
            value
            and value.strip()
            and not self._is_placeholder(value)
            for value in required
        )


    def _base_url(
        self,
    ) -> str:

        return (
            f"https://{self.subdomain}"
            f"/v1/Accounts/"
            f"{self.account_sid}"
        )


    # =========================================================
    # PHONE NUMBER NORMALIZATION
    # =========================================================

    @staticmethod
    def _normalize_phone_number(
        phone_number: str,
    ) -> str:

        phone = phone_number.strip()

        # Remove spaces, brackets and hyphens
        phone = (
            phone
            .replace(" ", "")
            .replace("-", "")
            .replace("(", "")
            .replace(")", "")
        )

        # Indian number:
        #
        # 9876543210
        #
        # becomes:
        #
        # +919876543210

        if (
            phone.isdigit()
            and len(phone) == 10
            and phone.startswith(
                ("6", "7", "8", "9")
            )
        ):

            phone = "+91" + phone

        # Convert:
        #
        # 919876543210
        #
        # to:
        #
        # +919876543210

        elif (
            phone.isdigit()
            and len(phone) == 12
            and phone.startswith("91")
        ):

            phone = "+" + phone

        return phone


    # =========================================================
    # SMS
    # =========================================================

    def send_sms(
        self,
        phone_number: str,
        message: str,
    ) -> dict:

        # -----------------------------------------------------
        # VALIDATE PHONE
        # -----------------------------------------------------

        if not phone_number.strip():

            return {
                "success": False,
                "mode": (
                    "exotel"
                    if self.enabled
                    else "simulation"
                ),
                "method": "sms",
                "status": "failed",
                "message": (
                    "Recipient phone number is empty."
                ),
            }


        # -----------------------------------------------------
        # VALIDATE MESSAGE
        # -----------------------------------------------------

        if not message.strip():

            return {
                "success": False,
                "mode": (
                    "exotel"
                    if self.enabled
                    else "simulation"
                ),
                "method": "sms",
                "status": "failed",
                "message": (
                    "SMS message is empty."
                ),
            }


        # -----------------------------------------------------
        # NORMALIZE PHONE
        # -----------------------------------------------------

        normalized_phone = (
            self._normalize_phone_number(
                phone_number
            )
        )

        print(
            "DriveGuard SMS recipient:",
            normalized_phone,
        )


        # -----------------------------------------------------
        # SIMULATION MODE
        # -----------------------------------------------------

        if not self.enabled:

            print("\n" + "-" * 60)

            print(
                "DRIVEGUARD SMS SIMULATION"
            )

            print("-" * 60)

            print(
                f"Recipient : {normalized_phone}"
            )

            print(
                f"Message   : {message}"
            )

            print("-" * 60 + "\n")

            return {
                "success": True,
                "mode": "simulation",
                "method": "sms",
                "status": "simulated",
                "message": (
                    "SMS simulation completed."
                ),
            }


        # -----------------------------------------------------
        # EXOTEL CONFIGURATION
        # -----------------------------------------------------

        if not self._configuration_complete():

            return {
                "success": False,
                "mode": "exotel",
                "method": "sms",
                "status": "failed",
                "message": (
                    "Exotel credentials are not "
                    "completely configured."
                ),
            }


        # -----------------------------------------------------
        # SMS SENDER VALIDATION
        #
        # Trial mode does NOT require an approved Sender ID.
        # Production mode DOES require one.
        # -----------------------------------------------------

        if (
            not self.trial_mode
            and self._is_placeholder(
                self.sms_sender_id
            )
        ):

            return {
                "success": False,
                "mode": "exotel",
                "method": "sms",
                "status": "failed",
                "message": (
                    "EXOTEL_SMS_SENDER_ID is missing "
                    "or still contains a placeholder."
                ),
            }


        # -----------------------------------------------------
        # SMS ENDPOINT
        # -----------------------------------------------------

        url = (
            f"{self._base_url()}"
            "/Sms/send"
        )


        # -----------------------------------------------------
        # SMS DATA
        # -----------------------------------------------------

        if self.trial_mode:

            # -------------------------------------------------
            # EXOTEL TRIAL SMS
            # -------------------------------------------------
            #
            # Trial accounts use the default Exotel
            # trial message and EXOSMS sender.
            #
            # The custom DriveGuard emergency message is
            # intentionally NOT sent during trial mode.
            # -------------------------------------------------

            effective_sender = "EXOSMS"

            effective_message = (
                "This is a test message powered by Exotel. "
                "Report abuse to +91808891888 -Exotel"
            )

            data = {
                "From": effective_sender,
                "To": normalized_phone,
                "Body": effective_message,
            }

        else:

            # -------------------------------------------------
            # PRODUCTION SMS
            # -------------------------------------------------

            effective_sender = (
                self.sms_sender_id
            )

            effective_message = message

            data = {
                "From": effective_sender,
                "To": normalized_phone,
                "Body": effective_message,
            }


        # -----------------------------------------------------
        # DLT TEMPLATE
        #
        # Do NOT attach the DLT template in trial mode.
        # -----------------------------------------------------

        if (
            not self.trial_mode
            and self.sms_template_id
            and not self._is_placeholder(
                self.sms_template_id
            )
        ):

            data["DltTemplateId"] = (
                self.sms_template_id
            )


        # -----------------------------------------------------
        # LOG REQUEST INFORMATION
        # -----------------------------------------------------

        print("\n" + "-" * 60)

        print(
            "DRIVEGUARD EXOTEL SMS REQUEST"
        )

        print("-" * 60)

        print(
            "URL:",
            url,
        )

        print(
            "Trial mode:",
            self.trial_mode,
        )

        print(
            "To:",
            normalized_phone,
        )

        print(
            "From:",
            effective_sender,
        )

        print(
            "DLT Template ID:",
            (
                self.sms_template_id
                if (
                    not self.trial_mode
                    and self.sms_template_id
                    and not self._is_placeholder(
                        self.sms_template_id
                    )
                )
                else "Not used"
            ),
        )

        print(
            "Message:",
            effective_message,
        )

        print("-" * 60)


        # -----------------------------------------------------
        # SEND REQUEST
        # -----------------------------------------------------

        try:

            response = requests.post(

                url,

                auth=(
                    self.api_key,
                    self.api_token,
                ),

                data=data,

                timeout=self.timeout_seconds,
            )


            # -------------------------------------------------
            # CAPTURE PROVIDER RESPONSE
            # -------------------------------------------------

            response_text = (
                response.text
                if response.text
                else ""
            )

            print(
                "Exotel HTTP status:",
                response.status_code,
            )

            print(
                "Exotel response:",
                response_text,
            )


            # -------------------------------------------------
            # SUCCESS
            # -------------------------------------------------

            if (
                200
                <= response.status_code
                < 300
            ):

                print(
                    "DriveGuard: Exotel accepted "
                    "the SMS request."
                )

                print("-" * 60 + "\n")

                return {
                    "success": True,
                    "mode": "exotel",
                    "method": "sms",
                    "status": "sent",
                    "status_code": (
                        response.status_code
                    ),
                    "message": (
                        "SMS request accepted "
                        "by Exotel."
                    ),
                    "provider_response":
                        response_text,
                }


            # -------------------------------------------------
            # PROVIDER ERROR
            # -------------------------------------------------

            print(
                "DriveGuard: Exotel rejected "
                "the SMS request."
            )

            print("-" * 60 + "\n")

            return {
                "success": False,
                "mode": "exotel",
                "method": "sms",
                "status": "failed",
                "status_code": (
                    response.status_code
                ),
                "message": (
                    "SMS request was rejected "
                    "by Exotel."
                ),
                "provider_response":
                    response_text,
            }


        except requests.Timeout as error:

            print(
                "DriveGuard: Exotel request timed out.",
                error,
            )

            return {
                "success": False,
                "mode": "exotel",
                "method": "sms",
                "status": "failed",
                "message": (
                    "SMS provider request timed out."
                ),
            }


        except requests.RequestException as error:

            print(
                "DriveGuard: Exotel connection error:",
                error,
            )

            return {
                "success": False,
                "mode": "exotel",
                "method": "sms",
                "status": "failed",
                "message": (
                    "Unable to connect to "
                    "the SMS provider."
                ),
                "error": str(error),
            }


    # =========================================================
    # PHONE CALL
    # =========================================================

    def make_call(
        self,
        phone_number: str,
    ) -> dict:

        if not phone_number.strip():

            return {
                "success": False,
                "mode": (
                    "exotel"
                    if self.enabled
                    else "simulation"
                ),
                "method": "call",
                "status": "failed",
                "message": (
                    "Recipient phone number is empty."
                ),
            }


        # -----------------------------------------------------
        # SIMULATION MODE
        # -----------------------------------------------------

        if not self.enabled:

            print("\n" + "-" * 50)

            print(
                "DRIVEGUARD CALL SIMULATION"
            )

            print("-" * 50)

            print(
                f"Recipient : {phone_number}"
            )

            print("-" * 50 + "\n")

            return {
                "success": True,
                "mode": "simulation",
                "method": "call",
                "status": "simulated",
                "message": (
                    "Call simulation completed."
                ),
            }


        # -----------------------------------------------------
        # EXOTEL CONFIGURATION
        # -----------------------------------------------------

        if not self._configuration_complete():

            return {
                "success": False,
                "mode": "exotel",
                "method": "call",
                "status": "failed",
                "message": (
                    "Exotel credentials are not "
                    "completely configured."
                ),
            }


        # -----------------------------------------------------
        # EXOPHONE
        # -----------------------------------------------------

        if self._is_placeholder(
            self.exophone
        ):

            return {
                "success": False,
                "mode": "exotel",
                "method": "call",
                "status": "failed",
                "message": (
                    "EXOTEL_EXOPHONE is missing "
                    "or still contains a placeholder."
                ),
            }


        # -----------------------------------------------------
        # CALL ENDPOINT
        # -----------------------------------------------------

        url = (
            f"{self._base_url()}"
            "/Calls/connect"
        )


        # -----------------------------------------------------
        # CALL DATA
        # -----------------------------------------------------

        data = {
            "From": self.exophone,
            "To": phone_number,
            "CallerId": self.exophone,
        }


        # -----------------------------------------------------
        # SEND CALL REQUEST
        # -----------------------------------------------------

        try:

            response = requests.post(

                url,

                auth=(
                    self.api_key,
                    self.api_token,
                ),

                data=data,

                timeout=self.timeout_seconds,
            )


            response_text = (
                response.text
                if response.text
                else ""
            )


            print(
                "Exotel Call HTTP status:",
                response.status_code,
            )

            print(
                "Exotel Call response:",
                response_text,
            )


            # -------------------------------------------------
            # SUCCESS
            # -------------------------------------------------

            if (
                200
                <= response.status_code
                < 300
            ):

                return {
                    "success": True,
                    "mode": "exotel",
                    "method": "call",
                    "status": "initiated",
                    "status_code": (
                        response.status_code
                    ),
                    "message": (
                        "Call request accepted "
                        "by Exotel."
                    ),
                    "provider_response":
                        response_text,
                }


            # -------------------------------------------------
            # FAILURE
            # -------------------------------------------------

            return {
                "success": False,
                "mode": "exotel",
                "method": "call",
                "status": "failed",
                "status_code": (
                    response.status_code
                ),
                "message": (
                    "Call request was rejected "
                    "by Exotel."
                ),
                "provider_response":
                    response_text,
            }


        except requests.Timeout:

            return {
                "success": False,
                "mode": "exotel",
                "method": "call",
                "status": "failed",
                "message": (
                    "Call provider request timed out."
                ),
            }


        except requests.RequestException as error:

            return {
                "success": False,
                "mode": "exotel",
                "method": "call",
                "status": "failed",
                "message": (
                    "Unable to connect to "
                    "the call provider."
                ),
                "error": str(error),
            }


    # =========================================================
    # COMBINED ALERT
    # =========================================================

    def send_alert(
        self,
        phone_number: str,
        message: str,
        method: AlertMethod,
    ) -> dict:

        results = []


        # -----------------------------------------------------
        # SMS
        # -----------------------------------------------------

        if method in (
            "sms",
            "sms_and_call",
        ):

            sms_result = self.send_sms(

                phone_number=phone_number,

                message=message,
            )

            results.append(
                sms_result
            )


        # -----------------------------------------------------
        # CALL
        # -----------------------------------------------------

        if method in (
            "call",
            "sms_and_call",
        ):

            call_result = self.make_call(

                phone_number=phone_number,
            )

            results.append(
                call_result
            )


        # -----------------------------------------------------
        # RESULT ANALYSIS
        # -----------------------------------------------------

        successful_results = [
            result

            for result in results

            if result.get("success") is True
        ]

        failed_results = [
            result

            for result in results

            if result.get("success") is not True
        ]


        # -----------------------------------------------------
        # OVERALL STATUS
        # -----------------------------------------------------

        if not failed_results:

            overall_status = "success"

        elif successful_results:

            overall_status = "partial"

        else:

            overall_status = "failed"


        # -----------------------------------------------------
        # FINAL RESULT
        # -----------------------------------------------------

        return {

            "success":
                overall_status == "success",

            "status":
                overall_status,

            "method":
                method,

            "mode":
                (
                    "exotel"
                    if self.enabled
                    else "simulation"
                ),

            "results":
                results,
        }


# =============================================================
# SINGLE SERVICE INSTANCE
# =============================================================

emergency_service = EmergencyService()