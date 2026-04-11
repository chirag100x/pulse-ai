from fastapi import HTTPException, UploadFile
from PIL import Image
import io

ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10MB

async def validate_and_read_image(file: UploadFile) -> tuple:
    """
    Validate an uploaded image file.
    Returns: (image_bytes: bytes, media_type: str)
    Raises HTTPException on invalid input.
    """
    if file.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status_code=415,
            detail=f"File type '{file.content_type}' not supported. "
                   f"Please upload jpeg, png, or webp."
        )
    
    image_bytes = await file.read()
    
    if len(image_bytes) == 0:
        raise HTTPException(
            status_code=422,
            detail="Uploaded file is empty."
        )
    
    if len(image_bytes) > MAX_FILE_SIZE_BYTES:
        mb = len(image_bytes) / (1024 * 1024)
        raise HTTPException(
            status_code=413,
            detail=f"File too large ({mb:.1f}MB). Maximum size is 10MB."
        )
    
    try:
        img = Image.open(io.BytesIO(image_bytes))
        img.verify()
    except Exception:
        raise HTTPException(
            status_code=422,
            detail="File is not a valid image or is corrupted."
        )
    
    return image_bytes, file.content_type
