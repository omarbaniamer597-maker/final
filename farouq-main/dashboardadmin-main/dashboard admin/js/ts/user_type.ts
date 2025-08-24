// types.ts
export interface User {
    id: number;
    username: string;
    password: string;
    firstName: string;
    lastName: string;
    address: string;
    systemSize: string;
    systemPrice: string;
    phoneNumber: string;
    documents: boolean[];
}

export type CompletionStatus = 'complete' | 'incomplete';

export interface CompletionStats {
    completed: number;
    total: number;
}