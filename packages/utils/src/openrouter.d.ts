export type ChatMessage = {
    role: string;
    content: string;
};
export declare function callOpenRouterAI(messages: ChatMessage[]): Promise<{
    role: string;
    content: string;
}>;
