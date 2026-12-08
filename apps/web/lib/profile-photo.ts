import {
  isSupportedProfilePhotoMimeType,
  PROFILE_PHOTO_SIZE_LIMIT,
} from "@coaching-erp/shared";

export { PROFILE_PHOTO_SIZE_LIMIT };

export async function readProfilePhoto(file: File): Promise<string> {
  if (!isSupportedProfilePhotoMimeType(file.type)) {
    throw new Error("Choose a JPG, PNG, or WebP image.");
  }
  if (file.size > PROFILE_PHOTO_SIZE_LIMIT) {
    throw new Error("Choose an image smaller than 1 MB.");
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("The selected image could not be read."));
    });
    reader.addEventListener("error", () =>
      reject(new Error("The selected image could not be read.")),
    );
    reader.addEventListener("abort", () =>
      reject(new Error("The selected image could not be read.")),
    );
    reader.readAsDataURL(file);
  });

  await new Promise<void>((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve());
    image.addEventListener("error", () =>
      reject(new Error("Choose a valid image file.")),
    );
    image.src = dataUrl;
  });

  return dataUrl;
}
