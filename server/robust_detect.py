import os
import cv2
import numpy as np

def crop_ref_template():
    # Load rava-kesari as the reference
    img_path = r'c:\Users\dodga\OneDrive\Desktop\Ashana Restaurant\Images\sweets\rava-kesari.png'
    img = cv2.imread(img_path)
    if img is None:
        return None
    h, w, _ = img.shape
    scale = 1000.0 / w
    img_res = cv2.resize(img, (1000, int(h * scale)))
    # Crop "ASHANA" text from the 1000px version
    # It is roughly at y: 20 to 75, x: 330 to 670
    crop = img_res[20:75, 330:670]
    return cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)

def run_detection():
    template = crop_ref_template()
    if template is None:
        print("Error: Reference template could not be loaded.")
        return
        
    src_dir = r'c:\Users\dodga\OneDrive\Desktop\Ashana Restaurant\Images'
    matches = []
    non_matches = []
    
    for root, _, files in os.walk(src_dir):
        for file in files:
            if file.lower().endswith('.png'):
                path = os.path.join(root, file)
                img = cv2.imread(path)
                if img is None:
                    continue
                
                # Resize image copy to standard width 1000
                h, w, _ = img.shape
                scale = 1000.0 / w
                img_res = cv2.resize(img, (1000, int(h * scale)))
                gray = cv2.cvtColor(img_res, cv2.COLOR_BGR2GRAY)
                
                # We search in the top 20% of the resized image
                search_h = int(img_res.shape[0] * 0.22)
                search_area = gray[0:search_h, :]
                
                # Apply template matching
                res = cv2.matchTemplate(search_area, template, cv2.TM_CCOEFF_NORMED)
                _, max_val, _, max_loc = cv2.minMaxLoc(res)
                
                rel_path = os.path.relpath(path, src_dir)
                if max_val > 0.65:
                    matches.append((rel_path, max_val, max_loc))
                else:
                    non_matches.append((rel_path, max_val))
                    
    print(f"--- MATCHES ({len(matches)}) ---")
    for path, score, loc in sorted(matches):
        print(f"{path}: score={score:.3f} at {loc}")
        
    print(f"--- NON-MATCHES ({len(non_matches)}) ---")
    for path, score in sorted(non_matches):
        print(f"{path}: score={score:.3f}")

if __name__ == '__main__':
    run_detection()
