/**
 * 对接flomo API的客户端类
 */
export class FlomoClient {
    private readonly apiUrl: string;

    /**
     * 构造函数
     * @param apiUrl - 专属记录API
     */
    constructor({ apiUrl }: { apiUrl: string }) {
        this.apiUrl = apiUrl;
    }

    /**
     * 写笔记方法
     * @param content - 笔记内容
     * @returns 记录API响应内容
     */
    async writeNote({ content }: { content: string }) {
        try {
            if (!content) {
                throw new Error("invalid content");
            }

            const req = {
                content,
            };

            const resp = await fetch(this.apiUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(req),
            });

            if (!resp.ok) {
                throw new Error(`request failed with status ${resp.statusText}`);
            }

            return resp.json();
        } catch (e) {
            throw e;
        }
    }
}