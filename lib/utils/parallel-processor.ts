/**
 * Parallel Processing Utility
 * 
 * Provides utilities for processing items in parallel with concurrency control
 */

/**
 * Process items in parallel with a concurrency limit
 * 
 * @param items - Array of items to process
 * @param processor - Async function to process each item
 * @param concurrencyLimit - Maximum number of concurrent operations (default: 20)
 * @returns Promise that resolves when all items are processed
 */
export async function processInParallel<T, R>(
  items: T[],
  processor: (item: T, index: number) => Promise<R>,
  concurrencyLimit: number = 20
): Promise<{ results: R[]; errors: Array<{ index: number; error: Error }> }> {
  const results: R[] = new Array(items.length);
  const errors: Array<{ index: number; error: Error }> = [];
  
  // Process items in batches
  for (let i = 0; i < items.length; i += concurrencyLimit) {
    const batch = items.slice(i, i + concurrencyLimit);
    const batchPromises = batch.map(async (item, batchIndex) => {
      const actualIndex = i + batchIndex;
      try {
        const result = await processor(item, actualIndex);
        results[actualIndex] = result;
        return { success: true, index: actualIndex };
      } catch (error) {
        errors.push({ 
          index: actualIndex, 
          error: error instanceof Error ? error : new Error(String(error))
        });
        return { success: false, index: actualIndex };
      }
    });
    
    // Wait for current batch to complete before starting next batch
    await Promise.all(batchPromises);
  }
  
  return { results, errors };
}

/**
 * Process items in parallel with progress tracking
 * 
 * @param items - Array of items to process
 * @param processor - Async function to process each item
 * @param onProgress - Callback for progress updates
 * @param concurrencyLimit - Maximum number of concurrent operations (default: 20)
 * @returns Promise that resolves when all items are processed
 */
export async function processInParallelWithProgress<T, R>(
  items: T[],
  processor: (item: T, index: number) => Promise<R>,
  onProgress: (completed: number, total: number, currentItem: T) => void,
  concurrencyLimit: number = 20
): Promise<{ results: R[]; errors: Array<{ index: number; error: Error }> }> {
  const results: R[] = new Array(items.length);
  const errors: Array<{ index: number; error: Error }> = [];
  let completed = 0;
  
  // Process items in batches
  for (let i = 0; i < items.length; i += concurrencyLimit) {
    const batch = items.slice(i, i + concurrencyLimit);
    const batchPromises = batch.map(async (item, batchIndex) => {
      const actualIndex = i + batchIndex;
      try {
        onProgress(completed, items.length, item);
        const result = await processor(item, actualIndex);
        results[actualIndex] = result;
        completed++;
        onProgress(completed, items.length, item);
        return { success: true, index: actualIndex };
      } catch (error) {
        errors.push({ 
          index: actualIndex, 
          error: error instanceof Error ? error : new Error(String(error))
        });
        completed++;
        onProgress(completed, items.length, item);
        return { success: false, index: actualIndex };
      }
    });
    
    // Wait for current batch to complete before starting next batch
    await Promise.all(batchPromises);
  }
  
  return { results, errors };
}

// Made with Bob
