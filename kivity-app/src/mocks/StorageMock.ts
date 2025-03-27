// StorageMock.ts
// This provides a mock implementation of Firebase Storage
// that works without requiring a real Firebase project

// Local storage key for storing "uploaded" files
const STORAGE_FILES_KEY = 'kivity_storage_files';

// Helper function to get files from localStorage
const getStorageFiles = (): Record<string, string> => {
  const filesJson = localStorage.getItem(STORAGE_FILES_KEY);
  return filesJson ? JSON.parse(filesJson) : {};
};

// Helper function to save files to localStorage
const saveStorageFiles = (files: Record<string, string>) => {
  localStorage.setItem(STORAGE_FILES_KEY, JSON.stringify(files));
};

// Mock Storage implementation
export const mockStorage = {
  // Mock reference function
  ref: (path: string) => {
    return {
      // Mock child function
      child: (childPath: string) => {
        const fullPath = path ? `${path}/${childPath}` : childPath;
        return mockStorage.ref(fullPath);
      },
      
      // Mock put function (for file upload)
      put: (file: File) => {
        console.log(`Mock Storage: Uploading file to ${path}`);
        
        // Create a new storage entry
        return new Promise<void>((resolve) => {
          // Simulate reading the file
          const reader = new FileReader();
          reader.onload = () => {
            const fileData = reader.result as string;
            const files = getStorageFiles();
            files[path] = fileData;
            saveStorageFiles(files);
            
            // Simulate a short delay
            setTimeout(() => {
              resolve();
            }, 300);
          };
          
          // Read the file as a data URL
          reader.readAsDataURL(file);
        })
        .then(() => {
          // Return a mock UploadTaskSnapshot
          return {
            ref: {
              getDownloadURL: () => {
                // In real Firebase, this would be a URL
                // For our mock, we just return the path which can be used as a key
                return Promise.resolve(`mock-storage-url:${path}`);
              },
            },
            state: 'success',
            metadata: {
              name: path.split('/').pop(),
              contentType: file.type,
              size: file.size,
              timeCreated: new Date().toISOString(),
            },
          };
        });
      },
      
      // Mock getDownloadURL function
      getDownloadURL: () => {
        console.log(`Mock Storage: Getting download URL for ${path}`);
        const files = getStorageFiles();
        
        if (files[path]) {
          // Return the stored data URL
          return Promise.resolve(files[path]);
        } else {
          // Return a mock URL
          return Promise.resolve(`mock-storage-url:${path}`);
        }
      },
      
      // Mock delete function
      delete: () => {
        console.log(`Mock Storage: Deleting file at ${path}`);
        const files = getStorageFiles();
        
        if (files[path]) {
          delete files[path];
          saveStorageFiles(files);
        }
        
        return Promise.resolve();
      },
    };
  },
};

export default mockStorage; 