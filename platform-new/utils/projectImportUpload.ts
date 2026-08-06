import multer from "multer";
import path from "path";
import { validExtensions } from "../entities/validator/common-custom-validators";
import { ValidationError } from "./errors";

const projectImportUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024,
  },
  fileFilter: (_req, file, cb) => {
    const allowedExtensions = validExtensions[file.mimetype];
    if (!allowedExtensions) {
      return cb(new ValidationError("Only CSV, XLS, and XLSX files are allowed"));
    }

    const ext = path.extname(file.originalname || "").replace(".", "").toLowerCase();
    if (ext && !allowedExtensions.includes(ext)) {
      return cb(new ValidationError("File extension does not match the uploaded file type"));
    }

    return cb(null, true);
  },
});

export const handleProjectImportUpload = (req: any, res: any, next: any) => {
  projectImportUpload.single("file")(req, res, (err: any) => {
    if (!err) {
      return next();
    }

    if (err?.name === "MulterError") {
      if (err.code === "LIMIT_FILE_SIZE") {
        return next(new ValidationError("Import file size must be 15 MB or less"));
      }

      if (err.code === "LIMIT_UNEXPECTED_FILE") {
        return next(new ValidationError('Import file must be uploaded in the "file" field'));
      }

      if (err.message === "Field name missing") {
        return next(
          new ValidationError(
            'Upload request is invalid. Send the file using multipart/form-data with the "file" field.',
          ),
        );
      }

      return next(new ValidationError(err.message || "Invalid upload request"));
    }

    return next(err);
  });
};

export default projectImportUpload;
