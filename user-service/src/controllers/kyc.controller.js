// import axios from "axios";
// import KycDocument from "../models/KycDocument.js";
// import fs from "fs";
// import FormData from "form-data";
// import { getDeepvueToken } from "../utils/deepvueAuth.js";

// export const extractPAN = async (req, res) => {
//   try {
//     const { file } = req; // multer uploaded file
//     if (!file) {
//       return res.status(400).json({ success: false, message: "No file uploaded" });
//     }

//     // Convert file to Base64
//     const fileBuffer = fs.readFileSync(file.path);
//     const base64Image = fileBuffer.toString("base64");

//     // Get Deepvue token
//     const token = await getDeepvueToken();

//     // Call Deepvue OCR API
//     const response = await axios.post(
//       "https://production.deepvue.tech/v1/documents/extraction/ind_pancard",
//       {
//         document1: base64Image, // base64 instead of file stream
//         name: ""                // optional
//       },
//       {
//         headers: {
//           Authorization: `Bearer ${token}`,
//           "x-api-key": process.env.DEEPVUE_CLIENT_SECRET,
//           "Content-Type": "application/json"
//         }
//       }
//     );

//     return res.json({
//       success: true,
//       message: "PAN extracted successfully",
//       data: response.data,
//     });

//   } catch (error) {
//     console.error("OCR Error:", error.response?.data || error.message);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to extract PAN details",
//       error: error.response?.data || error.message,
//     });
//   }
// };


// kyc.controller.js
// import axios from "axios";
// import KycDocument from "../models/KycDocument.js";
// import fs from "fs";
// import FormData from "form-data";
// import { getDeepvueToken } from "../utils/deepvueAuth.js";

// export const extractPAN = async (req, res) => {
//   try {
//     const { file } = req;
//     const { userId } = req.body; // userId must come from frontend

//     if (!file) {
//       return res.status(400).json({ success: false, message: "No file uploaded" });
//     }

//     if (!userId) {
//       return res.status(400).json({ success: false, message: "userId is required" });
//     }

//     // Prepare form-data for OCR
//     const formData = new FormData();
//     formData.append("document1", fs.createReadStream(file.path));

//     // Get Deepvue token
//     const token = await getDeepvueToken();

//     // OCR API call
//     const ocrResponse = await axios.post(
//       "https://production.deepvue.tech/v1/documents/extraction/ind_pancard",
//       formData,
//       {
//         headers: {
//           Authorization: `Bearer ${token}`,
//           "x-api-key": process.env.DEEPVUE_CLIENT_SECRET,
//           ...formData.getHeaders(),
//         },
//       }
//     );

//     const ocrData = ocrResponse.data;

//     // Extract PAN & Name from OCR response
//     const panNumber = ocrData?.data?.pan_number;
//     const name = ocrData?.data?.name_on_card;

//     if (!panNumber || !name) {
//       return res.status(400).json({
//         success: false,
//         message: "Could not extract PAN or Name from OCR response",
//         ocrData,
//       });
//     }

//     // Now verify PAN automatically
//     const verifyResponse = await axios.get(
//       "https://production.deepvue.tech/v1/verification/panbasic",
//       {
//         params: { pan_number: panNumber, name },
//         headers: {
//           Authorization: `Bearer ${token}`,
//           "x-api-key": process.env.DEEPVUE_CLIENT_SECRET,
//           "Content-Type": "application/json",
//         },
//       }
//     );

//     const verifyData = verifyResponse.data;

//     const isVerified =
//       verifyData?.data?.status === "VALID" &&
//       (verifyData?.data?.name_information?.match_score || 0) >= 80;

//     // Save in DB
//     const kyc = await KycDocument.create({
//       userId,
//       panNumber,
//       name,
//       panVerified: isVerified,
//       rawResponse: verifyData,
//     });

//     return res.json({
//       success: true,
//       message: isVerified ? "PAN Verified via OCR" : "PAN Invalid",
//       kyc,
//     });
//   } catch (error) {
//     console.error("OCR+Verify Error:", error.response?.data || error.message);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to extract & verify PAN",
//       error: error.response?.data || error.message,
//     });
//   }
// };

// export const verifyPAN = async (req, res) => {
//   try {
//     const { userId, panNumber, name } = req.body;
//     if (!userId || !panNumber || !name) {
//       return res.status(400).json({ success: false, message: "userId, panNumber and name are required" });
//     }

//     const token = await getDeepvueToken();

//     const response = await axios.get(
//       "https://production.deepvue.tech/v1/verification/panbasic",
//       {
//         params: { pan_number: panNumber, name },
//         headers: {
//           Authorization: `Bearer ${token}`,
//           "x-api-key": process.env.DEEPVUE_API_KEY,   // ⚠ different from CLIENT_SECRET
//           "Content-Type": "application/json",
//         },
//       }
//     );

//     const data = response.data;
//     const isVerified = data?.data?.status === "VALID" && (data?.data?.name_information?.match_score || 0) >= 80;

//     const kyc = await KycDocument.create({
//       userId,
//       panNumber,
//       name,
//       panVerified: isVerified,
//       rawResponse: data,
//     });

//     return res.json({
//       success: true,
//       message: isVerified ? "PAN Verified" : "PAN Invalid",
//       kyc,
//     });
//   } catch (error) {
//     console.error(error.response?.data || error.message);
//     return res.status(500).json({
//       success: false,
//       message: "PAN verification failed",
//       error: error.response?.data || error.message,
//     });
//   }
// };


import fs from "fs";
import axios from "axios";
import { getDeepvueToken } from "../utils/deepvueauth.js";
import KycDocument from "../models/kycdocument.js";

export const extractPAN = async (req, res) => {
  try {
    const { file } = req;
    const { userId } = req.body;

    if (!file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }
    if (!userId) {
      return res.status(400).json({ success: false, message: "userId is required" });
    }

    // Read file and convert to Base64
    const fileBuffer = fs.readFileSync(file.path);
    const base64Image = fileBuffer.toString("base64");

    // Get Deepvue token
    const token = await getDeepvueToken();

    // OCR API call with base64 JSON
    const ocrResponse = await axios.post(
      `${process.env.DEEPVUE_BASE_URL}/v1/documents/extraction/ind_pancard`,
      {
        document1: base64Image,
        name: "", // optional
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "x-api-key": process.env.DEEPVUE_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    const ocrData = ocrResponse.data;
    //console.log("🔎 OCR Response:", JSON.stringify(ocrData, null, 2));

    const panNumber = ocrData?.data?.id_number;
    const name = ocrData?.data?.name_on_card;

    if (!panNumber || !name) {
      return res.status(400).json({
        success: false,
        message: "Could not extract PAN or Name from OCR response",
        ocrData,
      });
    }

    // Verify PAN
    const verifyResponse = await axios.get(
      `${process.env.DEEPVUE_BASE_URL}/v1/verification/panbasic`,
      {
        params: { pan_number: panNumber, name },
        headers: {
          Authorization: `Bearer ${token}`,
          "x-api-key": process.env.DEEPVUE_API_KEY,
        },
      }
    );

    const verifyData = verifyResponse.data;
    //console.log("✅ Verify Response:", JSON.stringify(verifyData, null, 2));

    const isVerified =
      verifyData?.data?.status === "VALID" &&
      (verifyData?.data?.name_information?.match_score || 0) >= 80;

    const kyc = await KycDocument.create({
      userId,
      panNumber,
      name,
      panVerified: isVerified,
      rawResponse: verifyData,
    });

    return res.json({
      success: true,
      message: isVerified ? "PAN Verified via OCR" : "PAN Invalid",
      kyc,
    });
  } catch (error) {
    console.error("OCR+Verify Error:", error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to extract & verify PAN",
      error: error.response?.data || error.message,
    });
  }
};


export const verifyPAN = async (req, res) => {
  try {
    const { userId, panNumber, name } = req.body;

    if (!userId || !panNumber || !name) {
      return res.status(400).json({
        success: false,
        message: "userId, panNumber and name are required",
      });
    }

    const token = await getDeepvueToken();

    const response = await axios.get(
      `${process.env.DEEPVUE_BASE_URL}/v1/verification/panbasic`,
      {
        params: { pan_number: panNumber, name },
        headers: {
          Authorization: `Bearer ${token}`,
          "x-api-key": process.env.DEEPVUE_API_KEY,
        },
      }
    );

    const data = response.data;

    const isVerified =
      data?.data?.status === "VALID" &&
      (data?.data?.name_information?.match_score || 0) >= 80;

    const kyc = await KycDocument.create({
      userId,
      panNumber,
      name,
      panVerified: isVerified,
      rawResponse: data,
    });

    return res.json({
      success: true,
      message: isVerified ? "PAN Verified" : "PAN Invalid",
      kyc,
    });
  } catch (error) {
    console.error(error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      message: "PAN verification failed",
      error: error.response?.data || error.message,
    });
  }
};
