#!/usr/bin/env python3

import sys
import json
import re
from pdfminer.high_level import extract_pages
from pdfminer.layout import LTTextContainer

def extract_top_25_text(pdf_path):
    """Extract text from the top 25% of the first page."""
    top_text = []
    for page_layout in extract_pages(pdf_path):
        page_height = page_layout.height
        top_cutoff = page_height * 0.75  # Top 25%

        for element in page_layout:
            if isinstance(element, LTTextContainer):
                if element.y1 >= top_cutoff:
                    top_text.append(element.get_text().strip())

        break  # Only first page
    return "\n".join(top_text)

def extract_contact_info(text):
    """Extract contact information using regex patterns."""
    results = {
        "emails": re.findall(r'[\w\.-]+@[\w\.-]+\.\w+', text),
        "phones": re.findall(r'(\+?\d[\d\-\(\) ]{7,}\d)', text),
        "urls": re.findall(r'https?://\S+|www\.\S+', text)
    }
    return results

def detect_name_patterns(text):
    """Detect potential names using common patterns."""
    lines = text.strip().split('\n')
    potential_names = []
    
    # Look for lines that might be names (typically at the top, capitalized, etc.)
    for line in lines[:5]:  # Check first 5 lines
        line = line.strip()
        if line and len(line.split()) <= 4:  # Names typically 1-4 words
            # Check if it looks like a name (starts with capitals, no numbers/symbols)
            words = line.split()
            if all(word[0].isupper() and word.isalpha() for word in words if word):
                potential_names.append(line)
    
    return potential_names

def analyze_ats_header(pdf_path):
    """Analyze the ATS header section for contact information."""
    try:
        # Extract text from top 25% of first page
        header_text = extract_top_25_text(pdf_path)
        
        if not header_text.strip():
            return {
                "success": True,
                "atsHeader": [],
                "headerText": "",
                "contactInfo": {},
                "error": None
            }
        
        # Extract contact information
        contact_info = extract_contact_info(header_text)
        potential_names = detect_name_patterns(header_text)
        
        # Determine what types are present
        detected_types = []
        
        # Check for names
        if potential_names:
            if len(potential_names) > 1:
                detected_types.append("Duplicate")
            detected_types.append("Name")
        
        # Check for emails
        if contact_info["emails"]:
            if len(contact_info["emails"]) > 1:
                if "Duplicate" not in detected_types:
                    detected_types.append("Duplicate")
            detected_types.append("Email")
        
        # Check for phones
        if contact_info["phones"]:
            if len(contact_info["phones"]) > 1:
                if "Duplicate" not in detected_types:
                    detected_types.append("Duplicate")
            detected_types.append("Phone")
        
        # Check for URLs
        if contact_info["urls"]:
            if len(contact_info["urls"]) > 1:
                if "Duplicate" not in detected_types:
                    detected_types.append("Duplicate")
            detected_types.append("URL")
        
        return {
            "success": True,
            "atsHeader": detected_types,
            "headerText": header_text,
            "contactInfo": {
                "names": potential_names,
                "emails": contact_info["emails"],
                "phones": contact_info["phones"],
                "urls": contact_info["urls"]
            },
            "error": None
        }
        
    except Exception as e:
        return {
            "success": False,
            "atsHeader": [],
            "headerText": "",
            "contactInfo": {},
            "error": str(e)
        }

def main():
    if len(sys.argv) != 2:
        print("Usage: python ats_header_analyzer.py <pdf_path>", file=sys.stderr)
        sys.exit(1)
    
    pdf_path = sys.argv[1]
    
    try:
        result = analyze_ats_header(pdf_path)
        print(json.dumps(result))
        
    except Exception as e:
        result = {
            "success": False,
            "atsHeader": [],
            "headerText": "",
            "contactInfo": {},
            "error": str(e)
        }
        print(json.dumps(result))
        sys.exit(1)

if __name__ == "__main__":
    main()