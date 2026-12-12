import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import dotenv from 'dotenv';
dotenv.config();

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

export const uploadOnCloudinary = async (localFilePath) => {
    const removeTempFile = async () => {
        if (!localFilePath) return;
        try {
            await fs.promises.unlink(localFilePath);
        } catch (cleanupError) {
            if (cleanupError.code !== "ENOENT") {
                console.warn("Could not remove temporary upload:", cleanupError.message);
            }
        }
    };

    try {
        if (!localFilePath) return null;
        const missingCredentials = [
            "CLOUDINARY_CLOUD_NAME",
            "CLOUDINARY_API_KEY",
            "CLOUDINARY_API_SECRET",
        ].filter(name => !process.env[name]);
        if (missingCredentials.length) {
            console.error("Cloudinary upload unavailable; missing environment variables:", missingCredentials.join(", "));
            await removeTempFile();
            return null;
        }

        // upload the file on cloudinary
        const response = await cloudinary.uploader.upload(localFilePath, {
            resource_type: "auto"
        });
        // file has been uploaded successfull
        // console.log("file is uploaded on cloudinary ", response.url);
        await removeTempFile();
        return response.secure_url;

    } catch (error) {
        // Log only Cloudinary's error message; never log API credentials.
        console.error("Cloudinary upload failed:", error?.message || "Unknown Cloudinary error");
        await removeTempFile();
        return null;
    }
}
