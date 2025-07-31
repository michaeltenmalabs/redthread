#!/usr/bin/env python3

import sys
import json
from pdfminer.high_level import extract_pages
from pdfminer.layout import LTTextContainer, LTChar
from collections import Counter

# Standard fonts list based on the provided table
STANDARD_FONTS = {
    'arial', 'calibri', 'cambria', 'times new roman', 'georgia', 
    'helvetica', 'verdana', 'trebuchet ms', 'garamond', 'courier new',
    'tahoma', 'lucida console', 'times', 'courier', 'arial black'
}

def extract_fonts(pdf_path):
    """Extract all fonts used in the PDF."""
    fonts = []
    try:
        for page_layout in extract_pages(pdf_path):
            for element in page_layout:
                if isinstance(element, LTTextContainer):
                    for text_line in element:
                        for char in text_line:
                            if isinstance(char, LTChar):
                                fonts.append(char.fontname)
        return Counter(fonts)
    except Exception as e:
        print(f"Error extracting fonts: {str(e)}", file=sys.stderr)
        return Counter()

def normalize_font_name(font_name):
    """Normalize font name for comparison."""
    if not font_name:
        return ""
    
    # Remove common prefixes and suffixes
    font_name = font_name.lower()
    
    # Remove common font variations and technical suffixes
    variations_to_remove = [
        '-bold', '-italic', '-regular', '-light', '-medium', '-heavy',
        'bold', 'italic', 'regular', 'light', 'medium', 'heavy',
        'mt', 'ps', 'std', 'pro', 'unicode', 'ms', 'cyr',
        '+', '-', '_'
    ]
    
    for variation in variations_to_remove:
        font_name = font_name.replace(variation, '')
    
    # Clean up extra spaces and trim
    font_name = ' '.join(font_name.split())
    
    return font_name

def is_standard_font(font_name):
    """Check if a font is considered standard."""
    normalized_name = normalize_font_name(font_name)
    
    # Direct match
    if normalized_name in STANDARD_FONTS:
        return True
    
    # Check if any standard font is contained in the normalized name
    for standard_font in STANDARD_FONTS:
        if standard_font in normalized_name or normalized_name in standard_font:
            return True
    
    return False

def analyze_fonts(pdf_path):
    """Analyze fonts used in the PDF and determine if they are standard."""
    try:
        font_counts = extract_fonts(pdf_path)
        
        if not font_counts:
            return {
                "success": True,
                "fontStatus": "UNKNOWN",
                "fonts": {},
                "standardFonts": [],
                "nonStandardFonts": [],
                "error": None
            }
        
        # Analyze each font
        standard_fonts = []
        non_standard_fonts = []
        
        for font_name, count in font_counts.items():
            if is_standard_font(font_name):
                standard_fonts.append({"name": font_name, "count": count})
            else:
                non_standard_fonts.append({"name": font_name, "count": count})
        
        # Determine overall status
        total_chars = sum(font_counts.values())
        standard_chars = sum(item["count"] for item in standard_fonts)
        
        # If 80% or more characters use standard fonts, consider it standard
        if total_chars > 0:
            standard_percentage = (standard_chars / total_chars) * 100
            font_status = "STANDARD" if standard_percentage >= 80 else "NOT STANDARD"
        else:
            standard_percentage = 0
            font_status = "UNKNOWN"
        
        return {
            "success": True,
            "fontStatus": font_status,
            "fonts": dict(font_counts),
            "standardFonts": standard_fonts,
            "nonStandardFonts": non_standard_fonts,
            "standardPercentage": round(standard_percentage, 1) if total_chars > 0 else 0,
            "error": None
        }
        
    except Exception as e:
        return {
            "success": False,
            "fontStatus": "ERROR",
            "fonts": {},
            "standardFonts": [],
            "nonStandardFonts": [],
            "standardPercentage": 0,
            "error": str(e)
        }

def main():
    if len(sys.argv) != 2:
        print("Usage: python font_analyzer.py <pdf_path>", file=sys.stderr)
        sys.exit(1)
    
    pdf_path = sys.argv[1]
    
    try:
        result = analyze_fonts(pdf_path)
        print(json.dumps(result))
        
    except Exception as e:
        result = {
            "success": False,
            "fontStatus": "ERROR",
            "fonts": {},
            "standardFonts": [],
            "nonStandardFonts": [],
            "standardPercentage": 0,
            "error": str(e)
        }
        print(json.dumps(result))
        sys.exit(1)

if __name__ == "__main__":
    main()