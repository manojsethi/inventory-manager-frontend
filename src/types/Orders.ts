import { Product, User } from "./services";

export interface Order {
    _id: string;
    orderId: string;
    user: User;
    billDate: string;
    status: 'paid' | 'cancelled';
    totalAmount: number;
    quantity:number;
    productId:Product,
    variantId:any;
    paymentMethod?: string;
    image?: string
    createdAt: string;
    orderStatus:string;
    updatedAt: string;
}