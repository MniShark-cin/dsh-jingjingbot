/**
 * dsh-napcat-bridge: 原子文件写入工具
 * 将内容安全写入临时文件后，通过原子重命名 (fs.rename) 替换目标文件，防止并发与写入中途断电损坏。
 */
export declare function atomicWriteFileSync(targetPath: string, content: string | Buffer, encoding?: BufferEncoding): void;
export declare function atomicWriteFile(targetPath: string, content: string | Buffer, encoding?: BufferEncoding): Promise<void>;
