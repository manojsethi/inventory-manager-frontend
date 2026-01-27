import React, { useState, useEffect } from 'react';
import {
    Card,
    Typography,
    Row,
    Col,
    Button,
    Space,
    Table,
    Tag,
    Descriptions,
    Divider,
    message,
    Spin,
    Breadcrumb,
    Image,
    Upload,
    Modal,
    Popconfirm,
} from 'antd';
import {
    EditOutlined,
    PrinterOutlined,
    DownloadOutlined,
    UserOutlined,
    CalendarOutlined,
    UploadOutlined,
    CheckOutlined,
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { Order } from '../../types/Orders';
import orderService from '../../services/order.service';
import { uploadService } from '../../services/uploadService';
import { ImageType } from '../../types/services/requests/upload';

const { Title, Text } = Typography;

const OrderDetails: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [orderDetails, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [uploadFile, setUploadFile] = useState<any>(null);
    const [openModal, setOpenModal] = useState(false);

    useEffect(() => {
        if (id) {
            loadOrderDetails();
        }
    }, [id]);

    const loadOrderDetails = async () => {
        try {
            setLoading(true);
            const data = await orderService.getById(id!);
            setOrder(data);
        } catch (error) {
            message.error('Failed to load order details');
            navigate('/orders');
        } finally {
            setLoading(false);
        }
    };

    const handleUpdateOrder = async () => {
        if (!orderDetails) return;
        try {
            setLoading(true);
            let imageUrl = '';
            if (uploadFile) {
                // Determine type, fallback to SALE_BILL as safe default for now
                const uploaded = await uploadService.uploadSingle(uploadFile, ImageType.ORDER);
                imageUrl = uploaded.url;
            }

            await orderService.update(orderDetails._id, {
                // @ts-ignore
                orderStatus: 'paid', 
                image: imageUrl,
                paymentMethod:"online",
            });

            message.success('Order updated successfully');
            setOpenModal(false);
            loadOrderDetails();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Failed to update order');
        } finally {
            setLoading(false);
        }
    };


    const handleCancelOrder= async()=>{
         if (!orderDetails) return;
            try {
                setLoading(true);
                await orderService.update(orderDetails?._id, {
                    // @ts-ignore
                    orderStatus: 'cancelled', 
                   
                });
                message.success('Order cancelled successfully');
                // navigate('/orders');
            } catch (error: any) {
                message.error(error.response?.data?.error || 'Failed to cancel order');
            } finally {
                setLoading(false);
            }
    }

    if (loading) {
        return (
            <div className="p-6 flex items-center justify-center h-64">
                <Spin size="large" />
            </div>
        );
    }

    if (!orderDetails) {
        return (
            <div className="p-6 text-center">
                <Title level={3}>Order not found</Title>
                <Button onClick={() => navigate('/orders')}>Back to Orders</Button>
            </div>
        );
    }

    const itemColumns = [
        {
            title: 'Product',
            key: 'product',
            render: (record: Order) => (
                <div className="flex items-center">
                    {record.variantId?.images?.[0] && (
                        <Image
                            src={record.variantId.images[0]}
                            alt={record.productId?.name}
                            width={40}
                            className="mr-3 rounded"
                        />
                    )}
                    <div>
                        <div className="font-medium">{record.productId?.name}</div>
                        <div className="text-sm text-gray-500">SKU: {record.variantId?.sku}</div>
                    </div>
                </div>
            ),
        },
        {
            title: 'Quantity',
            dataIndex: 'quantity',
            key: 'quantity',
        },
        {
            title: 'Unit Price',
            key: 'unitPrice',
            render: (record: Order) => (
                <Text>₹{(record.productId?.currentPrice || 0).toFixed(2)}</Text>
            ),
        },
        {
            title: 'Total Price',
            dataIndex: 'totalAmount',
            key: 'totalAmount',
            render: (total: number) => (
                <Text strong>₹{(total || 0).toFixed(2)}</Text>
            ),
        },
    ];

    return (
        <div className="p-6">
            <div className="mb-6">
                <Breadcrumb
                    items={[
                        { title: <span className="text-blue-600 cursor-pointer" onClick={() => navigate('/orders')}>Orders</span> },
                        { title: <span className="text-gray-600">Order Details</span> },
                    ]}
                    className="mb-4"
                />

                <div className="flex justify-between items-center mb-4">
                    <div>
                        <Title level={2} className="mb-2">Order ID: #{orderDetails.orderId}</Title>
                        <div className="flex items-center space-x-4 text-gray-600">
                            <div className="flex items-center">
                                <CalendarOutlined className="mr-1" />
                                <Text>{dayjs(orderDetails.createdAt).format('DD/MM/YYYY')}</Text>
                            </div>
                            <div className="flex items-center">
                                <UserOutlined className="mr-1" />
                                <Text>{orderDetails.user?.name}</Text>
                            </div>
                        </div>
                    </div>
                    <Space>
                        <Button icon={<EditOutlined />} onClick={() => navigate(`/orders/edit/${orderDetails._id}`)}>Edit</Button>
                        <Button icon={<PrinterOutlined />} onClick={() => window.print()}>Print</Button>
                        <Button icon={<DownloadOutlined />}>Download</Button>
                    </Space>
                </div>
            </div>

            <Row gutter={24}>
                <Col span={16}>
                    <Card title="Customer Information" className="mb-6">
                        <Descriptions column={2}>
                            <Descriptions.Item label="Customer Name">
                                <Text strong>{orderDetails.user?.name}</Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="Email">
                                <Text>{orderDetails.user?.email || '-'}</Text>
                            </Descriptions.Item>
                            <Descriptions.Item label="Status">
                                <Tag color={orderDetails.orderStatus === 'paid' ? 'success' : orderDetails?.orderStatus === 'pending' ? 'warning' : 'error'}>
                                    {orderDetails.orderStatus.toUpperCase()}
                                </Tag>
                            </Descriptions.Item>
                        </Descriptions>
                    </Card>

                    <Card title="Order Items" className="mb-6">
                        <Table
                            columns={itemColumns}
                            dataSource={[orderDetails]}
                            rowKey="_id"
                            pagination={false}
                            size="small"
                        />
                    </Card>
                </Col>

                <Col span={8}>
                    <Card title="Order Summary" className="mb-6">
                        <div className="space-y-4">
                            <div className="flex justify-between">
                                <Text>Subtotal:</Text>
                                <Text>₹{(orderDetails.productId?.currentPrice * orderDetails.quantity).toFixed(2)}</Text>
                            </div>
                            <Divider />
                            <div className="flex justify-between text-lg">
                                <Text strong>Total Amount:</Text>
                                <Text strong className="text-green-600">₹{orderDetails.totalAmount.toFixed(2)}</Text>
                            </div>
                        </div>
                    </Card>

                        {orderDetails.orderStatus === 'pending' && <Card title="Actions">
                            <div className="space-y-2">
                            {orderDetails.orderStatus === 'pending' && <Button
                                    type="primary"
                                    icon={<CheckOutlined />}
                                    block
                                    onClick={() => setOpenModal(true)}
                                >
                                    Accept Order
                                </Button>}
                                {orderDetails.orderStatus === 'pending' &&
                                 <Popconfirm
                        title="Delete Order"
                        description="Are you sure you want to cancel this order? This action cannot be undone."
                        onConfirm={handleCancelOrder}
                        okText="Yes, Cancel"
                        cancelText="Cancel"
                        className='mt-3'
                        okType="danger"
                    > <Button className='mt-2'  danger block>Cancel Order</Button></Popconfirm>}

                                <Modal
                                    title="Accept Order & Upload Image"
                                    open={openModal}
                                    onOk={handleUpdateOrder}
                                    onCancel={() => setOpenModal(false)}
                                    okText="Submit"
                                >
                                    <div className="space-y-4  ">
                                        <Text>Please upload an image to update the order status.</Text>
                                    <div>
                                        <Upload
                                            beforeUpload={(file) => {
                                                setUploadFile(file);
                                                return false;
                                            }}
                                            maxCount={1}
                                            listType="picture"
                                        >
                                            <Button icon={<UploadOutlined />}>Select Image</Button>
                                        </Upload>
                                    </div>
                                    </div>
                                </Modal>
                                {/* <Button icon={<DownloadOutlined />} block>Download PDF</Button> */}
                            </div>
                        </Card>}
                </Col>
            </Row>
        </div>
    );
};

export default OrderDetails;
