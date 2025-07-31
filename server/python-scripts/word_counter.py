#!/usr/bin/env python3

import sys
import json
import re
from pdfminer.high_level import extract_text

def count_words(pdf_path):
    """Count the number of words in a PDF file."""
    try:
        # Extract text from PDF
        text = extract_text(pdf_path)
        
        if not text:
            return 0
            
        # Clean text and count words
        # Remove extra whitespace and split by whitespace
        words = re.findall(r'\b\w+\b', text)
        return len(words)
        
    except Exception as e:
        print(f"Error counting words: {str(e)}", file=sys.stderr)
        return -1

def main():
    if len(sys.argv) != 2:
        print("Usage: python word_counter.py <pdf_path>", file=sys.stderr)
        sys.exit(1)
    
    pdf_path = sys.argv[1]
    
    try:
        word_count = count_words(pdf_path)
        
        result = {
            "success": True,
            "wordCount": word_count,
            "error": None
        }
        
        print(json.dumps(result))
        
    except Exception as e:
        result = {
            "success": False,
            "wordCount": -1,
            "error": str(e)
        }
        print(json.dumps(result))
        sys.exit(1)

if __name__ == "__main__":
    main()