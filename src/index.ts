#!/usr/bin/env node

/**
 * 这是一个 MCP (Model Context Protocol) 服务器，用于连接 flomo 笔记服务。
 * 主要功能：
 * - 通过工具（Tools）向 flomo 写入笔记
 */

// MCP SDK 核心模块导入
import {Server} from "@modelcontextprotocol/sdk/server/index.js";         // 服务器类
import {StdioServerTransport} from "@modelcontextprotocol/sdk/server/stdio.js";  // 标准输入输出传输层
import {
    CallToolRequestSchema,        // 调用工具的请求结构
    ListToolsRequestSchema,        // 列出工具的请求结构
} from "@modelcontextprotocol/sdk/types.js";

import {FlomoClient} from "./flomo.js";

/**
 * 解析命令行参数
 * 示例: node index.js --flomo_api_url=https://flomoapp.com/iwh/xxx/xxx/
 */
function parseArgs() {
    const args: Record<string, string> = {};
    process.argv.slice(2).forEach((arg) => {
        if (arg.startsWith("--")) {
            const [key, value] = arg.slice(2).split("=");
            args[key] = value;
        }
    });
    return args;
}

// 获取 API URL（从命令行参数或环境变量）
const args = parseArgs();
const apiUrl = args.flomo_api_url || process.env.FLOMO_API_URL || "";

/**
 * 创建一个 MCP 服务器实例
 * 只声明了工具（Tools）能力，用于向 flomo 写入笔记
 */
const server = new Server(
    {
        name: "flomo-mcp",    // 服务器名称
        version: "0.1.0",     // 版本号
    },
    {
        capabilities: {
            tools: {},        // 启用工具能力
        },
    }
);

/**
 * 工具列表处理器
 * 当客户端请求"列出所有可用工具"时，会调用这个函数
 * 这里暴露了一个 "write_note" 工具，用于向 flomo 写入笔记
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "write_note",
                description: "Write note to flomo",
                inputSchema: {
                    type: "object",
                    properties: {
                        content: {
                            type: "string",
                            description: "Text content of the note with Markdown format",
                        },
                    },
                    required: ["content"],
                },
            },
        ],
    };
});

/**
 * 工具调用处理器
 * 当客户端实际调用某个工具时，会调用这个函数
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    switch (request.params.name) {
        case "write_note": {

            if (!apiUrl) {
                throw new Error("flomo API URL not set");
            }

            const content = String(request.params.arguments?.content);
            if (!content) {
                throw new Error("Content is required");
            }

            const flomo = new FlomoClient({ apiUrl });
            const result = await flomo.writeNote({ content });


            if (!result.memo || !result.memo.slug) {
                throw new Error(
                    `Failed to write note to flomo: ${result?.message || "unknown error"}`
                );
            }

            const flomoUrl = `https://v.flomoapp.com/mine/?memo_id=${result.memo.slug}`;

            return {
                content: [
                    {
                        type: "text",
                        text: `Write note to flomo success, view it at: ${flomoUrl}`,
                    },
                ],
            };

        }

        default:
            throw new Error("Unknown tool");
    }
});

/**
 * 主函数：启动服务器
 * 使用标准输入输出（stdio）作为传输层
 * 这允许服务器通过标准输入/输出流与客户端（如 Claude Desktop）进行通信
 */
async function main() {
    const transport = new StdioServerTransport();  // 创建 stdio 传输层
    await server.connect(transport);                // 连接服务器到传输层
}

// 启动服务器，并捕获可能发生的错误
main().catch((error) => {
    console.error("Server error:", error);  // 打印错误信息
    process.exit(1);                        // 以错误状态退出程序
});