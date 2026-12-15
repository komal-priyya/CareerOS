const multer = require("multer");
const path = require("path");
const crypto = require("crypto");
const fs= require("fs");
const uploadDir = path.join(__dirname, "../../uploads");

fs.mkdirSync(uploadDir, { recursive: true });
const storage = multer.diskStorage({
    destination:(req,file,cb)=>{
        cb(null, uploadDir);
          // Where should the image be saved
    },
    filename: (req,file,cb)=>{

         const extension = path.extname(file.originalname);
 const uniqueName =Date.now() + "-" + crypto.randomUUID() + extension;
            // What should the saved image be called?
 cb(null, uniqueName);
    }
})




const allowedTypes = new Set([
  "image/jpeg", "image/png", "image/webp", "image/gif",
  "application/pdf", "text/plain", "text/markdown", "text/csv",
  "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (!allowedTypes.has(file.mimetype)) {
      return cb(new Error("Upload a PDF, text, image, Word, Excel, or PowerPoint file"));
    }

    cb(null, true);
  },
  limits: { fileSize: 10 * 1024 * 1024 }
});

module.exports = upload;
