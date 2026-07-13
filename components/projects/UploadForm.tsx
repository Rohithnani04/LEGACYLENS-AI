'use client';

/**
 * UploadForm Component
 * 
 * File upload form with drag-and-drop support for ZIP files.
 * Shows upload progress and handles file validation.
 */

import React, { useState, useCallback } from 'react';
import {
  FileUploader,
  FileUploaderDropContainer,
  FileUploaderItem,
  Button,
  InlineNotification,
  ProgressBar,
} from '@carbon/react';
import { Upload, CheckmarkFilled } from '@carbon/icons-react';
import { useProjectOperations } from '@/lib/hooks/useProjects';

/**
 * UploadForm Props
 */
interface UploadFormProps {
  projectId: string;
  onUploadComplete?: () => void;
}

/**
 * UploadForm Component
 */
export function UploadForm({ projectId, onUploadComplete }: UploadFormProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadComplete, setUploadComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { uploadFile } = useProjectOperations();

  /**
   * Validate file
   */
  const validateFile = (file: File): string | null => {
    // Check file type
    if (!file.name.endsWith('.zip')) {
      return 'Only ZIP files are supported';
    }

    // Check file size (max 100MB)
    const maxSize = 100 * 1024 * 1024; // 100MB
    if (file.size > maxSize) {
      return 'File size must be less than 100MB';
    }

    return null;
  };

  /**
   * Handle file selection
   */
  const handleFileChange = useCallback((event: any) => {
    const files = event.target?.files || event.addedFiles;
    if (!files || files.length === 0) return;

    const file = files[0] instanceof File ? files[0] : files[0].file;
    const validationError = validateFile(file);

    if (validationError) {
      setError(validationError);
      setSelectedFile(null);
      return;
    }

    setError(null);
    setSelectedFile(file);
    setUploadComplete(false);
  }, []);

  /**
   * Handle file drop
   */
  const handleFileDrop = useCallback((event: any, content: any) => {
    const files = content?.addedFiles;
    if (!files || files.length === 0) return;

    // Handle both file object formats
    const fileObj = files[0];
    const file = fileObj?.file || fileObj;
    
    if (!file) return;

    const validationError = validateFile(file);

    if (validationError) {
      setError(validationError);
      setSelectedFile(null);
      return;
    }

    setError(null);
    setSelectedFile(file);
    setUploadComplete(false);
  }, []);

  /**
   * Handle upload
   */
  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setError(null);
    setUploadProgress(0);

    try {
      await uploadFile(projectId, selectedFile, (progress) => {
        setUploadProgress(progress);
      });

      setUploadComplete(true);
      setIsUploading(false);

      if (onUploadComplete) {
        setTimeout(() => {
          onUploadComplete();
        }, 1500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  /**
   * Handle file removal
   */
  const handleFileRemove = () => {
    setSelectedFile(null);
    setUploadProgress(0);
    setUploadComplete(false);
    setError(null);
  };

  return (
    <div className="space-y-8">
      {error && (
        <InlineNotification
          kind="error"
          title="Upload Error"
          subtitle={error}
          onCloseButtonClick={() => setError(null)}
        />
      )}

      {!selectedFile ? (
        <div className="py-4">
          <FileUploaderDropContainer
            labelText="Drag and drop your ZIP file here or click to browse"
            accept={['.zip']}
            onAddFiles={handleFileDrop}
            onChange={handleFileChange}
          />
        </div>
      ) : (
        <div className="space-y-6">
          <FileUploaderItem
            name={selectedFile.name}
            status={uploadComplete ? 'complete' : isUploading ? 'uploading' : 'edit'}
            onDelete={handleFileRemove}
            invalid={!!error}
            errorSubject="Upload failed"
            errorBody={error || ''}
          />

          {isUploading && (
            <div className="py-2">
              <ProgressBar
                label="Uploading..."
                value={uploadProgress}
                max={100}
                helperText={`${Math.round(uploadProgress)}% complete`}
              />
            </div>
          )}

          {uploadComplete && (
            <InlineNotification
              kind="success"
              title="Upload Complete"
              subtitle="Your file has been uploaded successfully. Analysis will begin shortly."
              hideCloseButton
            />
          )}

          {!isUploading && !uploadComplete && (
            <div className="pt-2">
              <Button
                kind="primary"
                renderIcon={Upload}
                onClick={handleUpload}
                disabled={!selectedFile}
                size="lg"
              >
                Upload File
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
        <h4 className="text-base font-semibold text-gray-900 mb-4">Upload Requirements:</h4>
        <ul className="text-sm text-gray-600 space-y-4 list-disc list-inside leading-loose">
          <li className="leading-loose my-2" style={{ padding: '2px' }}>File must be in ZIP format</li>
          <li className="leading-loose my-2" style={{ padding: '2px' }}>Maximum file size: 100MB</li>
          <li className="leading-loose my-2" style={{ padding: '2px' }}>Should contain COBOL, JCL, copybooks, or related mainframe files</li>
          <li className="leading-loose my-2" style={{ padding: '2px' }}>Supported file types: .cbl, .cob, .cobol, .jcl, .cpy, .copy, .proc, .sas</li>
        </ul>
      </div>
    </div>
  );
}

// Made with Bob