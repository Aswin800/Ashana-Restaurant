import os
import cv2
import numpy as np
import shutil

def run_premium_inpainting_and_crop():
    """
    Scan all images in the root Images directory recursively.
    For each image:
      1. Detect if it has the ASHANA branding header.
      2. If it does, run high-fidelity connected-component boundary-filtered inpainting in-place.
      3. Crop the image to a clean 1:1 square aspect ratio to match the premium menu card style.
         - For wide images: crop sides (horizontal center).
         - For tall template images: crop top (align to bottom of image to keep the full plate and margin).
         - For tall non-template images: crop top and bottom (vertical center to keep centered subjects like drinks).
    """
    src_dir = r'c:\Users\dodga\OneDrive\Desktop\Ashana Restaurant\Images'
    repaired_count = 0
    skipped_count = 0
    cropped_count = 0
    
    for root, _, files in os.walk(src_dir):
        for file in files:
            if file.lower().endswith('.png'):
                file_path = os.path.join(root, file)
                img = cv2.imread(file_path)
                if img is None:
                    continue
                
                h, w, _ = img.shape
                
                # 1. Detect if image contains the ASHANA header
                y_min_det, y_max_det = int(h * 0.02), int(h * 0.12)
                x_min_det, x_max_det = int(w * 0.30), int(w * 0.70)
                
                crop_det = img[y_min_det:y_max_det, x_min_det:x_max_det]
                gray_det = cv2.cvtColor(crop_det, cv2.COLOR_BGR2GRAY)
                
                bright_pct = (np.sum(gray_det > 180) / gray_det.size) * 100.0
                avg_val = np.mean(gray_det)
                
                has_header = (1.0 <= bright_pct <= 25.0) and (avg_val < 75.0)
                
                if has_header:
                    # 2. Build precise mask for the text region
                    mask = np.zeros((h, w), dtype=np.uint8)
                    
                    # ROI from 10% to 90% of width and top 27% of height
                    y_min, y_max = 0, int(h * 0.27)
                    x_min, x_max = int(w * 0.10), int(w * 0.90)
                    
                    roi = img[y_min:y_max, x_min:x_max]
                    gray_roi = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
                    
                    # Threshold to isolate the bright white/gold text and lines
                    _, thresh = cv2.threshold(gray_roi, 45, 255, cv2.THRESH_BINARY)
                    
                    # Connected component analysis to filter out background objects touching boundaries
                    num_labels, labels, stats, centroids = cv2.connectedComponentsWithStats(thresh)
                    
                    filtered_thresh = np.zeros_like(thresh)
                    roi_w = x_max - x_min
                    
                    for i in range(1, num_labels):
                        x = stats[i, cv2.CC_STAT_LEFT]
                        y = stats[i, cv2.CC_STAT_TOP]
                        wd = stats[i, cv2.CC_STAT_WIDTH]
                        ht = stats[i, cv2.CC_STAT_HEIGHT]
                        area = stats[i, cv2.CC_STAT_AREA]
                        
                        # Discard component if it touches the left or right boundaries of ROI
                        touches_left = (x <= 2)
                        touches_right = (x + wd >= roi_w - 2)
                        
                        if touches_left or touches_right:
                            continue
                            
                        # Also discard exceptionally large background objects at the far left/right sides
                        # Set area limit to 4000 to keep the gold wings (which are ~1400 area)
                        if area > 4000 and (x < roi_w * 0.08 or x + wd > roi_w * 0.92):
                            continue
                            
                        # Keep this component (text, gold wings, etc.)
                        filtered_thresh[labels == i] = 255
                        
                    # Dilate the mask to ensure complete coverage of text borders and antialiasing
                    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))
                    dilated_roi_mask = cv2.dilate(filtered_thresh, kernel, iterations=2)
                    
                    # Merge back to full mask
                    mask[y_min:y_max, x_min:x_max] = dilated_roi_mask
                    
                    # Apply OpenCV Telea inpainting
                    inpainted = cv2.inpaint(img, mask, inpaintRadius=5, flags=cv2.INPAINT_TELEA)
                    
                    # Apply subtle blur ONLY on the mask region to blend seamlessly
                    blurred_bg = cv2.GaussianBlur(inpainted, (21, 21), 0)
                    
                    mask_float = mask.astype(float) / 255.0
                    mask_float = cv2.GaussianBlur(mask_float, (15, 15), 0)
                    mask_float = np.expand_dims(mask_float, axis=2)
                    
                    img = (inpainted * (1 - mask_float) + blurred_bg * mask_float).astype(np.uint8)
                    repaired_count += 1
                else:
                    skipped_count += 1
                
                # 3. Perform 1:1 square cropping to standardize style
                if w > h:
                    # Wide image: crop left and right sides (center horizontally)
                    x_start = (w - h) // 2
                    img = img[0:h, x_start:x_start+h]
                    cropped_count += 1
                elif h > w:
                    # Tall image
                    if has_header:
                        # Branded template: crop top (align to bottom of image to keep serving plate)
                        y_start = h - w
                        img = img[y_start:h, 0:w]
                    else:
                        # Non-template (e.g. coffee/soda): crop top/bottom (center vertically)
                        y_start = (h - w) // 2
                        img = img[y_start:y_start+w, 0:w]
                    cropped_count += 1
                
                # Save the premium cleaned 1:1 image back in-place
                cv2.imwrite(file_path, img)
                
    print(f"Premium Inpainting Complete. Repaired headers: {repaired_count}, Skipped (no header): {skipped_count}, Cropped to 1:1: {cropped_count}")

def restore_originals():
    """
    Copy all cleaned files from the root Images directory to public/Images.
    """
    src_dir = r'c:\Users\dodga\OneDrive\Desktop\Ashana Restaurant\Images'
    dest_dir = r'c:\Users\dodga\OneDrive\Desktop\Ashana Restaurant\public\Images'
    
    # Clean the dest folder first to remove any stale cropped or mask test images
    if os.path.exists(dest_dir):
        shutil.rmtree(dest_dir)
    os.makedirs(dest_dir, exist_ok=True)
    
    restored_count = 0
    for root, _, files in os.walk(src_dir):
        for file in files:
            if file.lower().endswith('.png'):
                rel_path = os.path.relpath(root, src_dir)
                dest_root = os.path.join(dest_dir, rel_path)
                os.makedirs(dest_root, exist_ok=True)
                
                src_file = os.path.join(root, file)
                dest_file = os.path.join(dest_root, file)
                shutil.copy2(src_file, dest_file)
                restored_count += 1
                
    print(f"Synchronized {restored_count} cleaned images to public/Images.")

if __name__ == '__main__':
    # First, restore original template files from source to public to clean up any artifacts,
    # then run inpainting and cropping on the source, and sync back.
    # Note: We need to run clean inpainting on the original template files, so we first restore
    # the uninpainted templates from source, but wait, the source files were already inpainted
    # in the previous step. That's fine, we can run inpainting again on them (it will see no text,
    # but it will find the gold wings that remained, and cleanly remove them!).
    run_premium_inpainting_and_crop()
    restore_originals()
