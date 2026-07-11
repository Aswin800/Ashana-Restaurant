import os
import cv2
import numpy as np

def test_criteria():
    src_dir = r'c:\Users\dodga\OneDrive\Desktop\Ashana Restaurant\Images'
    detected = []
    skipped = []
    
    for root, _, files in os.walk(src_dir):
        for file in files:
            if file.lower().endswith('.png'):
                path = os.path.join(root, file)
                img = cv2.imread(path)
                if img is None:
                    continue
                
                h, w, _ = img.shape
                # Define crop region: y: 2% to 12%, x: 30% to 70%
                y_min, y_max = int(h * 0.02), int(h * 0.12)
                x_min, x_max = int(w * 0.30), int(w * 0.70)
                
                crop = img[y_min:y_max, x_min:x_max]
                gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
                
                bright_pct = (np.sum(gray > 180) / gray.size) * 100.0
                avg_val = np.mean(gray)
                
                rel_path = os.path.relpath(path, src_dir)
                
                # Check criteria:
                # 1. We must have some bright white pixels of the text (e.g. > 1.0%)
                # 2. But not too many (e.g. < 25%) to avoid solid white regions
                # 3. The background must be dark (average value < 75)
                has_header = (1.0 <= bright_pct <= 25.0) and (avg_val < 75.0)
                
                if has_header:
                    detected.append((rel_path, bright_pct, avg_val))
                else:
                    skipped.append((rel_path, bright_pct, avg_val))
                    
    print(f"--- DETECTED ({len(detected)}) ---")
    for path, pct, avg in sorted(detected):
        print(f"  {path}: white={pct:.2f}%, avg={avg:.2f}")
        
    print(f"--- SKIPPED ({len(skipped)}) ---")
    for path, pct, avg in sorted(skipped):
        print(f"  {path}: white={pct:.2f}%, avg={avg:.2f}")

if __name__ == '__main__':
    test_criteria()
