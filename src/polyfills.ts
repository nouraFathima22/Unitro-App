/**
 * Browser polyfills for modern ECMAScript / TC39 standard proposals
 * required by modern pdfjs-dist (v4.x+ / v6.x+) and other libraries.
 */

// 1. Map.prototype.getOrInsertComputed & Map.prototype.getOrInsert
if (typeof (Map.prototype as any).getOrInsertComputed !== 'function') {
  (Map.prototype as any).getOrInsertComputed = function (key: any, callbackfn: (key: any) => any) {
    if (this.has(key)) {
      return this.get(key);
    }
    const value = callbackfn(key);
    this.set(key, value);
    return value;
  };
}

if (typeof (Map.prototype as any).getOrInsert !== 'function') {
  (Map.prototype as any).getOrInsert = function (key: any, defaultValue: any) {
    if (this.has(key)) {
      return this.get(key);
    }
    this.set(key, defaultValue);
    return defaultValue;
  };
}

// 2. Set.prototype.getOrInsert
if (typeof (Set.prototype as any).getOrInsert !== 'function') {
  (Set.prototype as any).getOrInsert = function (value: any) {
    if (this.has(value)) {
      return value;
    }
    this.add(value);
    return value;
  };
}

// 3. Promise.withResolvers
if (typeof (Promise as any).withResolvers !== 'function') {
  (Promise as any).withResolvers = function <T>() {
    let resolve!: (value: T | PromiseLike<T>) => void;
    let reject!: (reason?: any) => void;
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}

// 4. Object.groupBy
if (typeof (Object as any).groupBy !== 'function') {
  (Object as any).groupBy = function (items: any[], callbackfn: (item: any, index: number) => any) {
    const result = Object.create(null);
    let i = 0;
    for (const item of items) {
      const key = callbackfn(item, i++);
      if (key in result) {
        result[key].push(item);
      } else {
        result[key] = [item];
      }
    }
    return result;
  };
}

// 5. Map.groupBy
if (typeof (Map as any).groupBy !== 'function') {
  (Map as any).groupBy = function (items: any[], callbackfn: (item: any, index: number) => any) {
    const result = new Map();
    let i = 0;
    for (const item of items) {
      const key = callbackfn(item, i++);
      if (result.has(key)) {
        result.get(key).push(item);
      } else {
        result.set(key, [item]);
      }
    }
    return result;
  };
}

export {};
