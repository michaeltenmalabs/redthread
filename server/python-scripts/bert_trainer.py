#!/usr/bin/env python3
"""
BERT Training Script for Resume Analysis
Requires: transformers, torch, pandas, numpy, scikit-learn
"""

import sys
import json
import os
import pandas as pd
import numpy as np
from pathlib import Path

def main():
    try:
        # Check if required packages are available
        try:
            import torch
            from transformers import BertTokenizer, BertForSequenceClassification, TrainingArguments, Trainer
            from sklearn.model_selection import train_test_split
        except ImportError as e:
            print(f"Missing required packages. Please install: pip install transformers torch pandas numpy scikit-learn", file=sys.stderr)
            print(f"Import error: {e}", file=sys.stderr)
            sys.exit(1)

        # Parse command line arguments
        if len(sys.argv) < 6:
            print("Usage: bert_trainer.py <dataset_path> <model_name> <score_column> <text_column> <output_path> [training_params_json]", file=sys.stderr)
            sys.exit(1)

        dataset_path = sys.argv[1]
        model_name = sys.argv[2]
        score_column = sys.argv[3]
        text_column = sys.argv[4]
        output_path = sys.argv[5]
        
        # Default training parameters
        training_params = {
            "epochs": 3,
            "batchSize": 8,
            "learningRate": 2e-5,
            "testSplit": 0.2
        }
        
        if len(sys.argv) > 6:
            training_params.update(json.loads(sys.argv[6]))

        print(f"Starting BERT training for model: {model_name}")
        print(f"Dataset: {dataset_path}")
        print(f"Output: {output_path}")
        print(f"Training params: {training_params}")

        # Load and validate dataset
        if not os.path.exists(dataset_path):
            raise FileNotFoundError(f"Dataset file not found: {dataset_path}")

        df = pd.read_csv(dataset_path)
        
        if text_column not in df.columns:
            raise ValueError(f"Text column '{text_column}' not found in dataset. Available columns: {list(df.columns)}")
        if score_column not in df.columns:
            raise ValueError(f"Score column '{score_column}' not found in dataset. Available columns: {list(df.columns)}")

        # Clean and prepare data
        df = df[[text_column, score_column]].dropna()
        df[score_column] = pd.to_numeric(df[score_column], errors='coerce')
        df = df.dropna()  # Remove rows with non-numeric scores

        print(f"Loaded {len(df)} valid samples")
        print(f"Score range: {df[score_column].min():.2f} - {df[score_column].max():.2f}")

        if len(df) < 10:
            raise ValueError("Dataset too small. Need at least 10 samples for training.")

        # Initialize tokenizer and model
        print("Loading BERT model and tokenizer...")
        tokenizer = BertTokenizer.from_pretrained("bert-base-uncased")
        model = BertForSequenceClassification.from_pretrained("bert-base-uncased", num_labels=1)

        # Tokenize data
        print("Tokenizing data...")
        def tokenize_function(texts):
            return tokenizer(
                texts.tolist(),
                truncation=True,
                padding="max_length",
                max_length=512,
                return_tensors="pt"
            )

        # Split data
        train_texts, test_texts, train_scores, test_scores = train_test_split(
            df[text_column], 
            df[score_column], 
            test_size=training_params["testSplit"],
            random_state=42
        )

        print(f"Training samples: {len(train_texts)}")
        print(f"Test samples: {len(test_texts)}")

        # Create datasets
        train_encodings = tokenize_function(train_texts)
        test_encodings = tokenize_function(test_texts)

        class ResumeDataset(torch.utils.data.Dataset):
            def __init__(self, encodings, scores):
                self.encodings = encodings
                self.scores = scores.values

            def __getitem__(self, idx):
                item = {key: val[idx] for key, val in self.encodings.items()}
                item['labels'] = torch.tensor(self.scores[idx], dtype=torch.float)
                return item

            def __len__(self):
                return len(self.scores)

        train_dataset = ResumeDataset(train_encodings, train_scores)
        test_dataset = ResumeDataset(test_encodings, test_scores)

        # Training arguments
        os.makedirs(output_path, exist_ok=True)
        training_args = TrainingArguments(
            output_dir=output_path,
            evaluation_strategy="epoch",
            save_strategy="epoch",
            num_train_epochs=training_params["epochs"],
            per_device_train_batch_size=training_params["batchSize"],
            per_device_eval_batch_size=training_params["batchSize"],
            learning_rate=training_params["learningRate"],
            weight_decay=0.01,
            logging_dir=f"{output_path}/logs",
            save_total_limit=1,
            load_best_model_at_end=True,
            metric_for_best_model="eval_loss",
            greater_is_better=False,
            dataloader_num_workers=0,  # Avoid multiprocessing issues
        )

        # Create trainer
        trainer = Trainer(
            model=model,
            args=training_args,
            train_dataset=train_dataset,
            eval_dataset=test_dataset,
        )

        print("Starting training...")
        trainer.train()

        print("Evaluating model...")
        eval_results = trainer.evaluate()
        
        print("Saving model and tokenizer...")
        model.save_pretrained(output_path)
        tokenizer.save_pretrained(output_path)

        # Save model metadata
        model_info = {
            "model_name": model_name,
            "sample_count": len(df),
            "train_samples": len(train_texts),
            "test_samples": len(test_texts),
            "eval_loss": eval_results.get("eval_loss", 0),
            "training_params": training_params,
            "columns": {
                "text": text_column,
                "score": score_column
            },
            "score_range": {
                "min": float(df[score_column].min()),
                "max": float(df[score_column].max()),
                "mean": float(df[score_column].mean())
            }
        }

        with open(f"{output_path}/model_info.json", "w") as f:
            json.dump(model_info, f, indent=2)

        print(f"Training completed successfully!")
        print(f"Model saved to: {output_path}")
        print(f"Evaluation loss: {eval_results.get('eval_loss', 'N/A'):.4f}")

    except Exception as e:
        print(f"Training failed: {str(e)}", file=sys.stderr)
        import traceback
        traceback.print_exc()
        sys.exit(1)

if __name__ == "__main__":
    main()