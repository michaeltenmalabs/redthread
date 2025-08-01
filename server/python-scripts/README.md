# Complete Resume Analysis Python Script

A standalone Python script that performs comprehensive resume analysis including visual classification, ATS keyword analysis, and generates detailed CSV results.

## Features

- **S3 Integration**: Automatically connects to AWS S3 to process resume files
- **Multi-format Support**: Handles PDF, DOCX, DOC, and TXT files
- **Visual Classification**: Identifies visual vs document-based resume layouts
- **ATS Keyword Analysis**: Analyzes resumes against 8,896 ATS keywords across 4 categories
- **Comprehensive Scoring**: Generates ranking scores (0-100) based on multiple criteria
- **CSV Export**: Automatically exports detailed results to CSV format
- **Terminal Output**: Real-time progress and summary statistics

## Prerequisites

1. **Python 3.8+** installed on your system
2. **AWS S3 Access** with the following environment variables:
   - `AWS_ACCESS_KEY_ID`
   - `AWS_SECRET_ACCESS_KEY`
   - `S3_BUCKET_NAME`
   - `S3_REGION` (optional, defaults to us-east-1)

## Installation

1. Install Python dependencies:
```bash
pip install -r requirements.txt
```

2. Set up your environment variables:
```bash
export AWS_ACCESS_KEY_ID="your_access_key"
export AWS_SECRET_ACCESS_KEY="your_secret_key"
export S3_BUCKET_NAME="your_bucket_name"
export S3_REGION="us-east-1"
```

## Usage

Run the script with the number of resumes you want to analyze:

```bash
# Analyze 10 resumes (default)
python complete_resume_analysis.py

# Analyze 25 resumes
python complete_resume_analysis.py 25

# Analyze 100 resumes
python complete_resume_analysis.py 100
```

## Output

The script provides:

1. **Real-time terminal output** showing:
   - Progress for each resume being processed
   - Processing time per resume
   - Classification results (VISUAL/DOC/ERROR)
   - Individual ranking scores

2. **Summary statistics** including:
   - Total resumes processed
   - Success rate
   - Visual vs document-based breakdown
   - Average ranking scores
   - Top performing resumes

3. **CSV export** with columns:
   - Resume metadata (filename, S3 key, file size)
   - Classification results (visual/doc, text boxes, pages, words)
   - ATS analysis (header detection, keyword matches)
   - Scoring metrics (ranking score, font status)
   - Processing status and error details

## ATS Keywords Database

The script includes a comprehensive JSON-based ATS keywords database with 8,896 keywords across:

- **Technology Skills** (8,776 keywords): Programming languages, frameworks, tools, software
- **Skills** (35 keywords): Soft skills and professional competencies
- **Knowledge** (33 keywords): Domain knowledge areas
- **Abilities** (52 keywords): Physical and cognitive abilities

## Analysis Components

### Visual Classification
- Detects visual resume layouts vs standard document formats
- Analyzes text structure and formatting patterns
- Estimates text box counts and layout complexity

### ATS Keyword Analysis
- **Exact Matching**: Word boundary matching for precise keyword detection
- **Smart Matching**: Handles abbreviations, acronyms, and partial matches
- **Category Breakdown**: Results organized by keyword category
- **Detailed Results**: Lists specific keywords found per category

### Ranking Algorithm
The 0-100 ranking score considers:
- ATS keyword matches (40% weight)
- Header completeness (20% weight) 
- Content length appropriateness (20% weight)
- Page count optimization (10% weight)
- Professional formatting (10% weight)

## Error Handling

The script includes comprehensive error handling for:
- AWS S3 connection issues
- File download failures
- Document parsing errors
- Processing timeouts
- Invalid file formats

## Example Output

```
Starting Resume Analysis System
Target sample size: 25 resumes
--------------------------------------------------
Found 150 resume files in S3
Selected 25 resumes for analysis
--------------------------------------------------
[1/25] Analyzing: john_doe_resume.pdf
  ✓ Completed in 2.3s - DOC (78.5/100)
[2/25] Analyzing: jane_smith_visual.pdf
  ✓ Completed in 1.8s - VISUAL (65.2/100)
...

============================================================
RESUME ANALYSIS COMPLETE
============================================================
Total Resumes Processed: 25
Successful Analyses: 24
Visual Resumes: 8 (32.0%)
Document-based Resumes: 16
Processing Errors: 1
Total Processing Time: 45.2 seconds
Average Time per Resume: 1.8 seconds
Average Ranking Score: 72.3/100

Top Performing Resumes:
  1. senior_developer_resume.pdf - 89.2/100
  2. marketing_manager_cv.docx - 85.7/100
  3. data_scientist_resume.pdf - 82.1/100
============================================================

Results exported to: resume_analysis_results_20250801_035530.csv
Analysis complete! Check resume_analysis_results_20250801_035530.csv for detailed results.
```

## Notes

- The script randomly samples resumes from your S3 bucket
- Processing time varies based on file size and complexity
- Large files (>5MB) may take longer to process
- The script is designed to handle interruptions gracefully
- All temporary files are automatically cleaned up