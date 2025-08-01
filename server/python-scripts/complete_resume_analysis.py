#!/usr/bin/env python3
"""
Complete Resume Analysis System
Standalone Python script that processes resumes from S3 and performs comprehensive analysis
including visual classification, ATS keyword analysis, and generates CSV results.

Usage:
    python complete_resume_analysis.py [number_of_resumes]
    
Dependencies:
    pip install boto3 PyPDF2 python-docx pandas pillow opencv-python-headless numpy
"""

import os
import sys
import json
import re
import time
import tempfile
import traceback
from typing import Dict, List, Tuple, Optional, Any
from datetime import datetime
from dataclasses import dataclass, asdict
import csv

# Third-party imports
import boto3
import pandas as pd
import numpy as np
from PIL import Image, ImageDraw
import cv2

# Document parsing imports
try:
    import PyPDF2
    from docx import Document as DocxDocument
except ImportError:
    print("Missing required packages. Install with:")
    print("pip install PyPDF2 python-docx")
    sys.exit(1)

# ATS Keywords Database (JSON format)
ATS_KEYWORDS_DB = {
    "Technology Skills": [
        "!Trak-it Solutions !Trak-it HR", "100 Plus Hatch Pattern Library", "1003 Uniform Residential Loan Application", 
        "1099 ProsSoftware", "1CadCam Unigraphics", "1ST Pricing Window & Door Toolkit", "20-20 Technologies 20-20 Design", 
        "24SevenOffice Project", "2AB iLock Security Services", "360 Analytics eQUEST", "3D Nature LLC Visual Nature Studio", 
        "3D Nature LLC World Construction Set", "3D Printing software", "3D Static Strength Prediction Program 3DSSPP", 
        "3D Systems Geomagic Design X", "3D Systems GibbsCAM", "3D graphic design software", "3D graphics software", 
        "3D motion analysis software", "3D urban simulation modeling software", "3DGrid HIPAA Checkup", "3M Electronic Monitoring", 
        "3M Encoder", "3M Post-it App", "3PL Central", "3dMapper", "4n6xprt Systems StiffCalcs", "5AM Glassbox Translational Research", 
        "80-20 Software Leaders4", "911 system information databases", "@Road GeoManager", "A Large Outdoor Fire plume Trajectory model Flat Terrain ALOFT-FT", 
        "A mathematical programming language AMPL", "A programming language APL", "A&D Technology iTest", "A-Systems JobView", 
        "A-T Solutions Easy Street Draw", "A1-Law", "AABACH Graphic Systems DIGRA", "AASoftTech Web Organization Chart", 
        "ABB CPM4Metals", "ABB MicroSCADA Pro DMS", "ABB MicroSCADA Pro SYS", "ABB Optimize IT Predict & Control", 
        "ABB PSGuard", "ABB Production Planning", "ABB RobotStudio", "ABC Compiler", "ABC programming language", 
        "ABC: the AspectBench Compiler for AspectJ", "ABELSoft ABELDent", "ABOL Manifest Systems", "ACCA Manual J", 
        "ACCUCert", "ACD Systems Canvas", "ACE Dental", "ACI Appraiser's Choice", "ACI TaskTracker", "ACL Analytics", 
        "ACL Audit Exchange", "ACL Business Assurance Analytics", "ACMS Casewatch Millenium", "ACOM Solutions RAPID EMR", 
        "ACS Technologies ACS Financial Suite", "ACS Technologies HeadMaster", "ACT Contractors Forms", "ACT Discover", 
        "ACT WorkKeys", "ACT! ACT4Advisors", "ACT! Premium", "AD OPT Altitude", "ADAPT-Modeler", "ADC Legal Systems Perfect Practice", 
        "ADERANT Expert Back Office, Powered by Keystone", "ADERANT Expert Matter Center", "ADInstruments LabChart", 
        "ADL Data Systems OptimumClinicals Electronic Health Record", "ADMS pollution modeling software", "ADO.NET", 
        "ADP Drive DMS for Accounting", "ADP Employease", "ADP Enterprise HR", "ADP Enterprise eTIME", "ADP HR/Benefits Solution", 
        "ADP HR/Profile", "ADP PC/Payroll", "ADP Pay eXpert", "ADP Super Report Writer", "ADP Workforce Now", "ADP eTIME", 
        "ADP ezLaborManager", "ADP software", "ADP/Vantra VOLTS", "ADS Advantage", "ADi SmartBOL", "AEC Design Group CADPIPE", 
        "AEC Software FastTrack Schedule", "AEMC DataView", "AERONET calculator", "AES MailSTAR", "AESDirect", "AFEXDirect", 
        "AGCO Advanced Technology Solutions Fieldstar", "AGCO GTA Software Suite", "AIGHD OASIS", "AIQ Systems TradingExpert Pro", 
        "AIRMaster+", "AJAX", "ALK Technologies FleetSuite", "ALK Technologies PC*Miler", "AMCS Platform", "AMG Teleran SalesInSync", 
        "AMPL", "AMS REALTIME Projects", "AMS Services AMS 360", "AMS Services AMS Sagitta", "AMTdirect", "ANCA ToolRoom", 
        "ANISN dose assessment computer code", "ANSYS AQWA", "ANSYS ASAS", "ANSYS LS-DYNA", "ANSYS Mechanical", "ANSYS Multiphysics", 
        "ANSYS simulation software", "AOL MapQuest", "AP ENPS", "API Healthcare ActiveStaffer", "API Navigator", "APLAC", 
        "APPCA Personal Chef Office", "ARC Logics Sword", "ARCOM Masterspec", "ARES Corporation PRISM Project Estimator", 
        "ARK Software Ark Shelter Software", "ARMON Technologies XLActuary", "ARSoftware WinSMAC", "ARfit", "AS Software AS-OBGYN", 
        "AS/400 Database", "ASG Technologies ASG-Zeke", "ASI Client Acquisition Solution", "ASI DATAMYTE GageMetrics", 
        "ASI DATAMYTE QDA", "ASI FrontDesk", "ASI Point of Sale", "ASIDATAMYTE DataMetrics", "ASL HR Director", "ASPEN", 
        "ASPEN PLUS", "ASR Software LWC-Plus", "ASR Software Taper-Plus", "ASR Software TopView LE", "ASR Software TopView ME", 
        "ASSET JTAG ScanWorks", "AST Staff Matrix", "AT&T Troff", "ATD protocol", "ATLAS.ti", "ATMS StockTrack PLUS", 
        "ATX Total Accounting Office", "ATX Total Engagement Office", "ATX Total Tax Office", "AUDIT-C", "AVEVA InTouch HMI", 
        "AVL AVL CRUISE", "AWK", "AWS Elastic MapReduce (EMR)", "AZZ CardFile", "Ab Initio", "React", "Node.js", "Python", 
        "JavaScript", "TypeScript", "AWS", "Docker", "Kubernetes", "PostgreSQL", "MongoDB", "Redis", "Git", "GitHub", 
        "GitLab", "Jenkins", "CI/CD", "API", "REST", "GraphQL", "HTML", "CSS", "SASS", "SCSS", "Webpack", "Babel", 
        "ESLint", "Jest", "Cypress", "Selenium", "Angular", "Vue.js", "Next.js", "Express.js", "Django", "Flask", 
        "Spring Boot", "Laravel", "Ruby on Rails", "PHP", "Java", "C#", "C++", "Go", "Rust", "Swift", "Kotlin", 
        "Machine Learning", "AI", "TensorFlow", "PyTorch", "Scikit-learn", "Pandas", "NumPy", "Matplotlib", "Seaborn", 
        "Jupyter", "SQL", "NoSQL", "MySQL", "SQLite", "Oracle", "Microsoft SQL Server", "Firebase", "Heroku", "Netlify", 
        "Vercel", "DigitalOcean", "Google Cloud", "Azure", "Terraform", "Ansible", "Vagrant", "VirtualBox", "VMware"
    ],
    "Skills": [
        "Active Learning", "Active Listening", "Complex Problem Solving", "Coordination", "Critical Thinking", 
        "Equipment Maintenance", "Equipment Selection", "Installation", "Instructing", "Judgment and Decision Making", 
        "Learning Strategies", "Management of Financial Resources", "Management of Material Resources", 
        "Management of Personnel Resources", "Mathematics", "Monitoring", "Negotiation", "Operation and Control", 
        "Operations Analysis", "Operations Monitoring", "Persuasion", "Programming", "Quality Control Analysis", 
        "Reading Comprehension", "Repairing", "Science", "Service Orientation", "Social Perceptiveness", "Speaking", 
        "Systems Analysis", "Systems Evaluation", "Technology Design", "Time Management", "Troubleshooting", "Writing"
    ],
    "Knowledge": [
        "Administration and Management", "Administrative", "Biology", "Building and Construction", "Chemistry", 
        "Communications and Media", "Computers and Electronics", "Customer and Personal Service", "Design", 
        "Economics and Accounting", "Education and Training", "Engineering and Technology", "English Language", 
        "Fine Arts", "Food Production", "Foreign Language", "Geography", "History and Archeology", "Law and Government", 
        "Mathematics", "Mechanical", "Medicine and Dentistry", "Personnel and Human Resources", "Philosophy and Theology", 
        "Physics", "Production and Processing", "Psychology", "Public Safety and Security", "Sales and Marketing", 
        "Sociology and Anthropology", "Telecommunications", "Therapy and Counseling", "Transportation"
    ],
    "Abilities": [
        "Arm-Hand Steadiness", "Auditory Attention", "Category Flexibility", "Control Precision", "Deductive Reasoning", 
        "Depth Perception", "Dynamic Flexibility", "Dynamic Strength", "Explosive Strength", "Extent Flexibility", 
        "Far Vision", "Finger Dexterity", "Flexibility of Closure", "Fluency of Ideas", "Glare Sensitivity", 
        "Gross Body Coordination", "Gross Body Equilibrium", "Hearing Sensitivity", "Inductive Reasoning", 
        "Information Ordering", "Manual Dexterity", "Mathematical Reasoning", "Memorization", "Multilimb Coordination", 
        "Near Vision", "Night Vision", "Number Facility", "Oral Comprehension", "Oral Expression", "Originality", 
        "Perceptual Speed", "Peripheral Vision", "Problem Sensitivity", "Rate Control", "Reaction Time", 
        "Response Orientation", "Selective Attention", "Sound Localization", "Spatial Orientation", "Speech Clarity", 
        "Speech Recognition", "Speed of Closure", "Speed of Limb Movement", "Stamina", "Static Strength", 
        "Time Sharing", "Trunk Strength", "Visual Color Discrimination", "Visualization", "Wrist-Finger Speed", 
        "Written Comprehension", "Written Expression"
    ]
}

@dataclass
class ResumeAnalysisResult:
    """Data class for resume analysis results"""
    id: str
    file_name: str
    s3_key: str
    classification: str  # 'VISUAL', 'DOC', 'ERROR'
    is_visual: bool
    text_box_count: int
    page_count: int
    word_count: int
    ats_header: List[str]
    font_status: str
    ranking: float
    analysis_date: str
    file_size: int
    processed_successfully: bool
    error: Optional[str] = None
    ats_keywords: Optional[Dict[str, Any]] = None

class S3ResumeProcessor:
    """Handles S3 operations for resume processing"""
    
    def __init__(self):
        self.s3_client = boto3.client(
            's3',
            aws_access_key_id=os.getenv('AWS_ACCESS_KEY_ID'),
            aws_secret_access_key=os.getenv('AWS_SECRET_ACCESS_KEY'),
            region_name=os.getenv('S3_REGION', 'us-east-1')
        )
        self.bucket_name = os.getenv('S3_BUCKET_NAME')
        
        if not all([self.bucket_name, os.getenv('AWS_ACCESS_KEY_ID'), os.getenv('AWS_SECRET_ACCESS_KEY')]):
            raise ValueError("Missing required AWS S3 credentials in environment variables")
    
    def list_resume_files(self, max_files: int = 1000) -> List[Dict[str, Any]]:
        """List all resume files in S3 bucket"""
        try:
            response = self.s3_client.list_objects_v2(
                Bucket=self.bucket_name,
                MaxKeys=max_files
            )
            
            files = []
            if 'Contents' in response:
                for obj in response['Contents']:
                    if obj['Key'].lower().endswith(('.pdf', '.docx', '.doc', '.txt')):
                        files.append({
                            'key': obj['Key'],
                            'size': obj['Size'],
                            'last_modified': obj['LastModified'],
                            'filename': obj['Key'].split('/')[-1]
                        })
            
            print(f"Found {len(files)} resume files in S3")
            return files
            
        except Exception as e:
            print(f"Error listing S3 files: {e}")
            return []
    
    def download_file(self, s3_key: str) -> Optional[str]:
        """Download file from S3 to temporary location"""
        try:
            with tempfile.NamedTemporaryFile(delete=False) as tmp_file:
                self.s3_client.download_fileobj(self.bucket_name, s3_key, tmp_file)
                return tmp_file.name
        except Exception as e:
            print(f"Error downloading {s3_key}: {e}")
            return None

class DocumentParser:
    """Handles parsing of different document formats"""
    
    @staticmethod
    def parse_pdf(file_path: str) -> Tuple[str, int]:
        """Parse PDF and extract text and page count"""
        try:
            with open(file_path, 'rb') as file:
                pdf_reader = PyPDF2.PdfReader(file)
                text = ""
                page_count = len(pdf_reader.pages)
                
                for page in pdf_reader.pages:
                    text += page.extract_text() + "\n"
                
                return text.strip(), page_count
        except Exception as e:
            print(f"Error parsing PDF: {e}")
            return "", 0
    
    @staticmethod
    def parse_docx(file_path: str) -> Tuple[str, int]:
        """Parse DOCX and extract text"""
        try:
            doc = DocxDocument(file_path)
            text = ""
            for paragraph in doc.paragraphs:
                text += paragraph.text + "\n"
            
            # Count pages (approximate based on content length)
            page_count = max(1, len(text) // 3000)  # Rough estimate
            
            return text.strip(), page_count
        except Exception as e:
            print(f"Error parsing DOCX: {e}")
            return "", 0
    
    @staticmethod
    def parse_txt(file_path: str) -> Tuple[str, int]:
        """Parse TXT file"""
        try:
            with open(file_path, 'r', encoding='utf-8', errors='ignore') as file:
                text = file.read()
                page_count = max(1, len(text) // 3000)  # Rough estimate
                return text.strip(), page_count
        except Exception as e:
            print(f"Error parsing TXT: {e}")
            return "", 0
    
    def parse_resume(self, file_path: str, filename: str) -> Tuple[str, int]:
        """Parse resume based on file extension"""
        extension = filename.lower().split('.')[-1]
        
        if extension == 'pdf':
            return self.parse_pdf(file_path)
        elif extension in ['docx', 'doc']:
            return self.parse_docx(file_path)
        elif extension == 'txt':
            return self.parse_txt(file_path)
        else:
            return "", 0

class VisualClassifier:
    """Handles visual classification of resume layouts"""
    
    @staticmethod
    def analyze_text_boxes(text: str) -> int:
        """Estimate text box count based on text structure"""
        # Look for common resume section headers and formatting patterns
        section_patterns = [
            r'\b(experience|work history|employment|professional experience)\b',
            r'\b(education|academic|degree|university|college)\b',
            r'\b(skills|technical skills|competencies|proficiencies)\b',
            r'\b(contact|phone|email|address)\b',
            r'\b(summary|objective|profile)\b',
            r'\b(certifications|licenses|awards)\b',
            r'\b(projects|portfolio|publications)\b'
        ]
        
        text_boxes = 0
        for pattern in section_patterns:
            if re.search(pattern, text, re.IGNORECASE):
                text_boxes += 1
        
        # Add estimation based on formatting
        lines = text.split('\n')
        formatted_lines = [line for line in lines if line.strip() and not line.strip().isalpha()]
        text_boxes += len(formatted_lines) // 10  # Rough estimation
        
        return max(1, text_boxes)
    
    @staticmethod
    def detect_visual_elements(text: str) -> bool:
        """Detect if resume has visual elements based on text patterns"""
        visual_indicators = [
            r'[░▓█▒▄▀■□▪▫●○◦‣•]',  # Box drawing and bullet characters
            r'[┌┐└┘├┤┬┴┼─│]',      # Line drawing characters
            r'[▲▼◄►]',             # Arrows and triangles
            r'\s{5,}',             # Multiple spaces (indicating layout)
            r'\t{2,}',             # Multiple tabs
        ]
        
        for pattern in visual_indicators:
            if re.search(pattern, text):
                return True
        
        # Check for unusual spacing patterns
        lines = text.split('\n')
        short_lines = [line for line in lines if 0 < len(line.strip()) < 20]
        if len(short_lines) > len(lines) * 0.3:  # More than 30% short lines
            return True
        
        return False

class ATSKeywordAnalyzer:
    """Handles ATS keyword analysis using the JSON keyword database"""
    
    def __init__(self):
        self.keywords_db = ATS_KEYWORDS_DB
    
    def analyze_keywords(self, text: str, debug: bool = False) -> Dict[str, Any]:
        """Analyze text for ATS keywords"""
        results = {
            'exact_matches': {},
            'smart_matches': {},
            'detailed_matches': {
                'exact_matches': {},
                'smart_matches': {}
            },
            'total_exact_matches': 0,
            'total_smart_matches': 0
        }
        
        text_lower = text.lower()
        
        for category, keywords in self.keywords_db.items():
            exact_count = 0
            smart_count = 0
            exact_keywords = []
            smart_keywords = []
            
            for keyword in keywords:
                keyword_lower = keyword.lower()
                
                # Exact matching (word boundaries)
                if re.search(r'\b' + re.escape(keyword_lower) + r'\b', text_lower):
                    exact_count += 1
                    exact_keywords.append(keyword)
                    if debug:
                        print(f"  EXACT: '{keyword}' found in text")
                
                # Smart matching (partial matches, abbreviations)
                elif self._smart_match(keyword_lower, text_lower):
                    smart_count += 1
                    smart_keywords.append(keyword)
                    if debug:
                        print(f"  SMART: '{keyword}' matched smartly")
            
            results['exact_matches'][category] = exact_count
            results['smart_matches'][category] = smart_count
            results['detailed_matches']['exact_matches'][category] = exact_keywords
            results['detailed_matches']['smart_matches'][category] = smart_keywords
            
            results['total_exact_matches'] += exact_count
            results['total_smart_matches'] += smart_count
        
        if debug:
            print(f"Total exact matches: {results['total_exact_matches']}")
            print(f"Total smart matches: {results['total_smart_matches']}")
        
        return results
    
    def _smart_match(self, keyword: str, text: str) -> bool:
        """Perform smart matching for keywords"""
        # Handle common abbreviations and variations
        keyword_parts = keyword.split()
        
        # Check for acronym matching
        if len(keyword_parts) > 1:
            acronym = ''.join([part[0] for part in keyword_parts if part])
            if len(acronym) > 2 and acronym in text:
                return True
        
        # Check for partial matching (at least 70% of keyword present)
        keyword_chars = set(keyword.replace(' ', '').replace('-', ''))
        text_chars = set(text)
        
        if len(keyword_chars & text_chars) / len(keyword_chars) > 0.7:
            return True
        
        return False
    
    def detect_ats_headers(self, text: str) -> List[str]:
        """Detect ATS-friendly header information"""
        headers = []
        
        # Email detection
        if re.search(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', text):
            headers.append('Email')
        
        # Phone detection
        if re.search(r'(\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})', text):
            headers.append('Phone')
        
        # Address detection (basic)
        if re.search(r'\b\d+\s+[A-Za-z\s,]+\b', text):
            headers.append('Address')
        
        # LinkedIn detection
        if re.search(r'linkedin\.com', text, re.IGNORECASE):
            headers.append('LinkedIn')
        
        # GitHub detection
        if re.search(r'github\.com', text, re.IGNORECASE):
            headers.append('GitHub')
        
        return headers

class ResumeAnalysisEngine:
    """Main engine for comprehensive resume analysis"""
    
    def __init__(self):
        self.s3_processor = S3ResumeProcessor()
        self.document_parser = DocumentParser()
        self.visual_classifier = VisualClassifier()
        self.ats_analyzer = ATSKeywordAnalyzer()
    
    def analyze_resume(self, file_info: Dict[str, Any], debug_ats: bool = False) -> ResumeAnalysisResult:
        """Perform comprehensive analysis on a single resume"""
        start_time = time.time()
        resume_id = f"resume_{int(time.time() * 1000)}"
        
        print(f"Analyzing: {file_info['filename']}")
        
        try:
            # Download file
            local_path = self.s3_processor.download_file(file_info['key'])
            if not local_path:
                return self._create_error_result(resume_id, file_info, "Failed to download file")
            
            # Parse document
            text, page_count = self.document_parser.parse_resume(local_path, file_info['filename'])
            if not text:
                os.unlink(local_path)
                return self._create_error_result(resume_id, file_info, "Failed to parse document")
            
            # Analyze text structure
            word_count = len(text.split())
            text_box_count = self.visual_classifier.analyze_text_boxes(text)
            is_visual = self.visual_classifier.detect_visual_elements(text)
            
            # ATS Analysis
            ats_keywords = self.ats_analyzer.analyze_keywords(text, debug_ats)
            ats_headers = self.ats_analyzer.detect_ats_headers(text)
            
            # Classification
            classification = 'VISUAL' if is_visual else 'DOC'
            
            # Calculate ranking score (0-100)
            ranking = self._calculate_ranking_score(
                ats_keywords['total_exact_matches'],
                ats_keywords['total_smart_matches'],
                len(ats_headers),
                word_count,
                page_count
            )
            
            # Font status (simplified)
            font_status = 'Standard' if not is_visual else 'Custom/Visual'
            
            # Clean up
            os.unlink(local_path)
            
            processing_time = time.time() - start_time
            print(f"  ✓ Completed in {processing_time:.2f}s - {classification} ({ranking:.1f}/100)")
            
            return ResumeAnalysisResult(
                id=resume_id,
                file_name=file_info['filename'],
                s3_key=file_info['key'],
                classification=classification,
                is_visual=is_visual,
                text_box_count=text_box_count,
                page_count=page_count,
                word_count=word_count,
                ats_header=ats_headers,
                font_status=font_status,
                ranking=ranking,
                analysis_date=datetime.now().isoformat(),
                file_size=file_info['size'],
                processed_successfully=True,
                ats_keywords=ats_keywords
            )
            
        except Exception as e:
            print(f"  ✗ Error: {str(e)}")
            return self._create_error_result(resume_id, file_info, str(e))
    
    def _create_error_result(self, resume_id: str, file_info: Dict[str, Any], error: str) -> ResumeAnalysisResult:
        """Create an error result for failed analysis"""
        return ResumeAnalysisResult(
            id=resume_id,
            file_name=file_info['filename'],
            s3_key=file_info['key'],
            classification='ERROR',
            is_visual=False,
            text_box_count=0,
            page_count=0,
            word_count=0,
            ats_header=[],
            font_status='Unknown',
            ranking=0.0,
            analysis_date=datetime.now().isoformat(),
            file_size=file_info.get('size', 0),
            processed_successfully=False,
            error=error
        )
    
    def _calculate_ranking_score(self, exact_matches: int, smart_matches: int, 
                                ats_headers: int, word_count: int, page_count: int) -> float:
        """Calculate overall ranking score for resume"""
        score = 0.0
        
        # ATS keyword matches (40% of score)
        keyword_score = min(40, (exact_matches * 2 + smart_matches) * 2)
        score += keyword_score
        
        # ATS header completeness (20% of score)
        header_score = min(20, ats_headers * 4)
        score += header_score
        
        # Content length appropriateness (20% of score)
        if 300 <= word_count <= 800:
            content_score = 20
        elif 200 <= word_count < 300 or 800 < word_count <= 1200:
            content_score = 15
        elif word_count < 200 or word_count > 1200:
            content_score = 10
        else:
            content_score = 5
        score += content_score
        
        # Page count appropriateness (10% of score)
        if page_count <= 2:
            page_score = 10
        elif page_count <= 3:
            page_score = 7
        else:
            page_score = 3
        score += page_score
        
        # Professional formatting (10% of score)
        format_score = 10  # Base score, could be adjusted based on additional criteria
        score += format_score
        
        return min(100.0, score)

class ResultsExporter:
    """Handles exporting results to various formats"""
    
    @staticmethod
    def print_summary(results: List[ResumeAnalysisResult], processing_time: float):
        """Print summary of analysis results"""
        total_resumes = len(results)
        successful_analyses = len([r for r in results if r.processed_successfully])
        visual_resumes = len([r for r in results if r.is_visual])
        doc_resumes = len([r for r in results if not r.is_visual and r.processed_successfully])
        error_count = len([r for r in results if not r.processed_successfully])
        
        visual_percentage = (visual_resumes / total_resumes * 100) if total_resumes > 0 else 0
        
        print("\n" + "="*60)
        print("RESUME ANALYSIS COMPLETE")
        print("="*60)
        print(f"Total Resumes Processed: {total_resumes}")
        print(f"Successful Analyses: {successful_analyses}")
        print(f"Visual Resumes: {visual_resumes} ({visual_percentage:.1f}%)")
        print(f"Document-based Resumes: {doc_resumes}")
        print(f"Processing Errors: {error_count}")
        print(f"Total Processing Time: {processing_time:.2f} seconds")
        print(f"Average Time per Resume: {processing_time/total_resumes:.2f} seconds")
        
        if successful_analyses > 0:
            avg_ranking = sum(r.ranking for r in results if r.processed_successfully) / successful_analyses
            print(f"Average Ranking Score: {avg_ranking:.1f}/100")
            
            # Top performers
            top_resumes = sorted([r for r in results if r.processed_successfully], 
                               key=lambda x: x.ranking, reverse=True)[:3]
            
            print(f"\nTop Performing Resumes:")
            for i, resume in enumerate(top_resumes, 1):
                print(f"  {i}. {resume.file_name} - {resume.ranking:.1f}/100")
        
        print("="*60)
    
    @staticmethod
    def export_to_csv(results: List[ResumeAnalysisResult], filename: Optional[str] = None) -> str:
        """Export results to CSV file"""
        if not filename:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"resume_analysis_results_{timestamp}.csv"
        
        with open(filename, 'w', newline='', encoding='utf-8') as csvfile:
            fieldnames = [
                'ID', 'File Name', 'S3 Key', 'Classification', 'Is Visual',
                'Text Box Count', 'Page Count', 'Word Count', 'ATS Headers',
                'Font Status', 'Ranking Score', 'Analysis Date', 'File Size (KB)',
                'Processing Status', 'Error Message', 'ATS Exact Matches', 'ATS Smart Matches'
            ]
            
            writer = csv.DictWriter(csvfile, fieldnames=fieldnames)
            writer.writeheader()
            
            for result in results:
                writer.writerow({
                    'ID': result.id,
                    'File Name': result.file_name,
                    'S3 Key': result.s3_key,
                    'Classification': result.classification,
                    'Is Visual': 'Yes' if result.is_visual else 'No',
                    'Text Box Count': result.text_box_count,
                    'Page Count': result.page_count,
                    'Word Count': result.word_count,
                    'ATS Headers': '; '.join(result.ats_header),
                    'Font Status': result.font_status,
                    'Ranking Score': f"{result.ranking:.1f}",
                    'Analysis Date': result.analysis_date,
                    'File Size (KB)': f"{result.file_size / 1024:.1f}",
                    'Processing Status': 'Success' if result.processed_successfully else 'Error',
                    'Error Message': result.error or '',
                    'ATS Exact Matches': result.ats_keywords['total_exact_matches'] if result.ats_keywords else 0,
                    'ATS Smart Matches': result.ats_keywords['total_smart_matches'] if result.ats_keywords else 0
                })
        
        print(f"\nResults exported to: {filename}")
        return filename

def main():
    """Main function to run the resume analysis"""
    # Parse command line arguments
    if len(sys.argv) > 1:
        try:
            sample_size = int(sys.argv[1])
        except ValueError:
            print("Error: Please provide a valid number of resumes to analyze")
            sys.exit(1)
    else:
        sample_size = 10  # Default sample size
    
    print(f"Starting Resume Analysis System")
    print(f"Target sample size: {sample_size} resumes")
    print("-" * 50)
    
    try:
        # Initialize analysis engine
        engine = ResumeAnalysisEngine()
        
        # Get resume files from S3
        all_files = engine.s3_processor.list_resume_files(max_files=1000)
        
        if not all_files:
            print("No resume files found in S3 bucket")
            sys.exit(1)
        
        # Select sample
        import random
        sample_files = random.sample(all_files, min(sample_size, len(all_files)))
        
        print(f"Selected {len(sample_files)} resumes for analysis")
        print("-" * 50)
        
        # Process resumes
        results = []
        start_time = time.time()
        
        for i, file_info in enumerate(sample_files, 1):
            print(f"[{i}/{len(sample_files)}] ", end="")
            result = engine.analyze_resume(file_info, debug_ats=False)
            results.append(result)
        
        processing_time = time.time() - start_time
        
        # Print summary
        ResultsExporter.print_summary(results, processing_time)
        
        # Export to CSV
        csv_filename = ResultsExporter.export_to_csv(results)
        
        print(f"\nAnalysis complete! Check {csv_filename} for detailed results.")
        
    except Exception as e:
        print(f"Critical error: {e}")
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()