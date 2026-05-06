import axios from "axios";
import { getDeepvueToken } from "../utils/deepvueauth.js";
//import { getS3FileBase64 } from "./agents3service.js";


const DEEPVUE_BASE_URL = process.env.DEEPVUE_BASE_URL;

export async function verifyPanFromS3(s3Key) {
  try {
    const base64Image = await getS3FileBase64(s3Key);
    const token = await getDeepvueToken();

    // OCR
    const ocrResponse = await axios.post(
      `${DEEPVUE_BASE_URL}/v1/documents/extraction/ind_pancard`,
      { document1: base64Image },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-api-key": process.env.DEEPVUE_CLIENT_SECRET,
          "Content-Type": "application/json",
        },
      }
    );

    const ocrData = ocrResponse.data?.data;
    if (!ocrData?.id_number || !ocrData?.name_on_card) {
      throw new Error("PAN or Name could not be extracted from document");
    }

    const panNumber = ocrData.id_number;
    const name = ocrData.name_on_card;

    // PAN verification
    const verifyResponse = await axios.get(
      `${DEEPVUE_BASE_URL}/v1/verification/panbasic`,
      {
        params: { pan_number: panNumber, name },
        headers: {
          Authorization: `Bearer ${token}`,
          "x-api-key": process.env.DEEPVUE_CLIENT_SECRET,
        },
      }
    );

    const verifyData = verifyResponse.data?.data;
    const isVerified = verifyData?.status === "VALID" && (verifyData?.name_information?.match_score || 0) >= 80;

    return {
      panNumber,
      nameOnCard: name,
      verified: isVerified,
      deepvueResponse: verifyResponse.data,
    };
  } catch (err) {
    console.error("DeepVue PAN verification error:", err.message);
    throw new Error("PAN verification failed");
  }
}
