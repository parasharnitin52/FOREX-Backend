import fs from "fs";
import sharp from "sharp";
import axios from "axios";
import { getDeepvueToken } from "../utils/deepvueauth.js";

export const extractPAN = async (req, res) => {
  try {
    const filePath = req.file.path;

    // Compress + resize
    const compressedBuffer = await sharp(filePath)
      .resize({ width: 600 })          
      .jpeg({ quality: 50 })           
      .toBuffer();

    // Convert to Base64
    const base64Image = compressedBuffer.toString("base64");
    console.log("Base64 length:", base64Image.length);

    // Send to Deepvue OCR
    const response = await axios.post(
      `${process.env.DEEPVUE_BASE_URL}/v1/documents/extraction/ind_pancard`,
      {
        document1: base64Image,
        name: ""
      },
      {
        headers: {
          Authorization: `Bearer ${await getDeepvueToken()}`,
          "x-api-key": process.env.DEEPVUE_API_KEY,
          "Content-Type": "application/json",
        },
      }
    );

    return res.json({
      success: true,
      message: "PAN details extracted",
      data: response.data,
    });

  } catch (error) {
    console.error("❌ PAN OCR error:", error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to extract PAN details",
      error: error.response?.data || error.message,
    });
  }
};
