#!/usr/bin/env python3
"""
BERT Prediction Script for Resume Analysis
"""

import sys
import json
import os
import torch
from pathlib import Path

def main():
    try:
        # Check if required packages are available
        try:
            import torch
            from transformers import BertTokenizer, BertForSequenceClassification
        except ImportError as e:
            print(f"Missing required packages. Please install: pip install transformers torch", file=sys.stderr)
            print(f"Import error: {e}", file=sys.stderr)
            sys.exit(1)

        # Parse command line arguments
        if len(sys.argv) < 4:
            print("Usage: bert_predictor.py <model_path> <text> <output_path>", file=sys.stderr)
            sys.exit(1)

        model_path = sys.argv[1]
        text = sys.argv[2]
        output_path = sys.argv[3]

        print(f"Loading model from: {model_path}")
        
        # Check if model exists
        if not os.path.exists(model_path):
            raise FileNotFoundError(f"Model not found: {model_path}")

        # Load model and tokenizer
        tokenizer = BertTokenizer.from_pretrained(model_path)
        model = BertForSequenceClassification.from_pretrained(model_path)
        model.eval()

        print("Tokenizing input text...")
        # Tokenize input
        inputs = tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            padding="max_length",
            max_length=512
        )

        print("Making prediction...")
        # Make prediction
        with torch.no_grad():
            outputs = model(**inputs)
            prediction = float(outputs.logits.item())

        print(f"Prediction: {prediction:.4f}")

        # Save result
        result = {
            "success": True,
            "score": prediction,
            "model_path": model_path,
            "text_length": len(text)
        }

        with open(output_path, "w") as f:
            json.dump(result, f, indent=2)

        print(f"Result saved to: {output_path}")

    except Exception as e:
        print(f"Prediction failed: {str(e)}", file=sys.stderr)
        # Save error result
        error_result = {
            "success": False,
            "error": str(e)
        }
        
        try:
            with open(output_path, "w") as f:
                json.dump(error_result, f, indent=2)
        except:
            pass
            
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()