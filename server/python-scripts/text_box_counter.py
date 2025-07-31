#!/usr/bin/env python3

import sys
import json
from pdfminer.high_level import extract_pages
from pdfminer.layout import LTTextBoxHorizontal, LTTextBox

def count_text_boxes(pdf_path):
    """Count the number of text boxes in a PDF file."""
    try:
        count = 0
        for page_layout in extract_pages(pdf_path):
            for element in page_layout:
                if isinstance(element, (LTTextBox, LTTextBoxHorizontal)):
                    count += 1
        return count
    except Exception as e:
        print(f"Error counting text boxes: {str(e)}", file=sys.stderr)
        return -1

def main():
    if len(sys.argv) != 2:
        print("Usage: python text_box_counter.py <pdf_path>", file=sys.stderr)
        sys.exit(1)
    
    pdf_path = sys.argv[1]
    
    try:
        text_box_count = count_text_boxes(pdf_path)
        
        result = {
            "success": True,
            "textBoxCount": text_box_count,
            "error": None
        }
        
        print(json.dumps(result))
        
    except Exception as e:
        result = {
            "success": False,
            "textBoxCount": -1,
            "error": str(e)
        }
        print(json.dumps(result))
        sys.exit(1)

if __name__ == "__main__":
    main()