#!/usr/bin/env python3
"""
Visual Resume Classification Script
Classifies resumes as VISUAL or DOC based on pixel analysis
"""

import sys
import json
from pdf2image import convert_from_path
from PIL import Image
import numpy as np
import os

def calculate_bw_color_ratio(pdf_path):
    """
    Calculate black/white vs color pixel ratio for a PDF
    
    Args:
        pdf_path (str): Path to the PDF file
    
    Returns:
        dict: Color analysis results
    """
    try:
        print(f"Converting PDF to image: {pdf_path}", file=sys.stderr)
        # Convert PDF to image (first page) with lower DPI for faster processing
        images = convert_from_path(pdf_path, dpi=100, first_page=1, last_page=1)
        if not images:
            print("No images converted from PDF", file=sys.stderr)
            return None
        
        print(f"Image converted, analyzing colors...", file=sys.stderr)
        img = images[0].convert('RGB')
        data = np.array(img)

        # Calculate per pixel if R, G, B are equal → grayscale
        r, g, b = data[:,:,0], data[:,:,1], data[:,:,2]
        is_bw = (r == g) & (g == b)
        total_pixels = data.shape[0] * data.shape[1]
        bw_pixels = np.sum(is_bw)
        color_pixels = total_pixels - bw_pixels

        return {
            'total_pixels': int(total_pixels),
            'black_white_pixels': int(bw_pixels),
            'color_pixels': int(color_pixels),
            'bw_percentage': round(bw_pixels / total_pixels * 100, 2),
            'color_percentage': round(color_pixels / total_pixels * 100, 2)
        }
    except Exception as e:
        print(f"Error calculating color ratio for {pdf_path}: {str(e)}", file=sys.stderr)
        return None

def is_visual_resume(pdf_path, pixel_threshold=0.05):
    """
    Determine if a resume is visual or document-based
    
    Args:
        pdf_path (str): Path to the PDF file
        pixel_threshold (float): Threshold for visual classification (default: 0.05)
    
    Returns:
        bool: True if visual, False if document-based
    """
    try:
        print(f"Checking if resume is visual: {pdf_path}", file=sys.stderr)
        # Convert first page of PDF to image with lower DPI for faster processing
        images = convert_from_path(pdf_path, first_page=1, last_page=1, dpi=100)
        if not images:
            print("No images for visual analysis", file=sys.stderr)
            return False

        img = images[0].convert('RGB')
        img_np = np.array(img)
        print(f"Image processed for visual analysis", file=sys.stderr)

        # Define "light pixel" (almost white)
        light_pixel = np.array([240, 240, 240])
        mask = np.all(img_np > light_pixel, axis=2)
        light_ratio = np.sum(mask) / (img_np.shape[0] * img_np.shape[1])

        # If a large portion is not light (i.e., dark or colored), it's likely visual
        is_visual = (1 - light_ratio) > pixel_threshold
        
        return is_visual
        
    except Exception as e:
        print(f"Error processing {pdf_path}: {str(e)}", file=sys.stderr)
        return False

def classify_resume(pdf_path):
    """
    Classify a single resume and return classification data
    
    Args:
        pdf_path (str): Path to the PDF file
    
    Returns:
        dict: Classification result with metadata
    """
    try:
        is_visual = is_visual_resume(pdf_path)
        color_ratio = calculate_bw_color_ratio(pdf_path)
        
        # Get file metadata
        file_stats = os.stat(pdf_path)
        file_size = file_stats.st_size
        
        result = {
            "filename": os.path.basename(pdf_path),
            "classification": "VISUAL" if is_visual else "DOC",
            "is_visual": bool(is_visual),
            "file_size": int(file_size),
            "color_ratio": color_ratio,
            "processed_successfully": True,
            "error": ""
        }
        
        return result
        
    except Exception as e:
        return {
            "filename": os.path.basename(pdf_path),
            "classification": "ERROR",
            "is_visual": False,
            "file_size": 0,
            "processed_successfully": False,
            "error": str(e)
        }

def main():
    """
    Main function - processes command line arguments
    Expected usage: python visual_classifier.py <pdf_path>
    """
    if len(sys.argv) != 2:
        print("Usage: python visual_classifier.py <pdf_path>", file=sys.stderr)
        sys.exit(1)
    
    pdf_path = sys.argv[1]
    
    if not os.path.exists(pdf_path):
        result = {
            "filename": os.path.basename(pdf_path),
            "classification": "ERROR",
            "is_visual": False,
            "file_size": 0,
            "processed_successfully": False,
            "error": f"File not found: {pdf_path}"
        }
        print(json.dumps(result))
        sys.exit(1)
    
    # Classify the resume
    result = classify_resume(pdf_path)
    
    # Output JSON result
    print(json.dumps(result))

if __name__ == "__main__":
    main()