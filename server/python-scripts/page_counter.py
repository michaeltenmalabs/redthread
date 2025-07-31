#!/usr/bin/env python3

import sys
import json
from pdf2image import convert_from_path

def count_pdf_pages(pdf_path):
    """Count the number of pages in a PDF file."""
    try:
        # Use pdf2image to get page count - more reliable than other methods
        images = convert_from_path(pdf_path, first_page=1, last_page=1)
        # Get total page count by attempting to convert all pages
        all_images = convert_from_path(pdf_path)
        return len(all_images)
    except Exception as e:
        print(f"Error counting pages: {str(e)}", file=sys.stderr)
        return -1

def main():
    if len(sys.argv) != 2:
        print("Usage: python page_counter.py <pdf_path>", file=sys.stderr)
        sys.exit(1)
    
    pdf_path = sys.argv[1]
    
    try:
        page_count = count_pdf_pages(pdf_path)
        
        result = {
            "success": True,
            "pageCount": page_count,
            "error": None
        }
        
        print(json.dumps(result))
        
    except Exception as e:
        result = {
            "success": False,
            "pageCount": -1,
            "error": str(e)
        }
        print(json.dumps(result))
        sys.exit(1)

if __name__ == "__main__":
    main()