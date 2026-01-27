import React, { useState, useEffect } from 'react';
import {
    Table,
    Button,
    Space,
    Input,
    Select,
    Card,
    Typography,
    Popconfirm,
    message,
    Tag,
    Tooltip,
    Badge,
    Avatar,
    DatePicker,
} from 'antd';
import {
    PlusOutlined,
    SearchOutlined,
    EditOutlined,
    DeleteOutlined,
    EyeOutlined,
    ReloadOutlined,
    DollarOutlined,
    UserOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { saleBillService } from '../../services/saleBillService';
import type { SaleBill } from '../../types/saleBill';
import dayjs from 'dayjs';
import orderService from '../../services/order.service';
import { Order } from '../../types/Orders';

const { Title, Text } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

const Orders: React.FC = () => {
    const navigate = useNavigate();
    const [saleBills, setSaleBills] = useState<SaleBill[]>([]);
    const [loading, setLoading] = useState(false);
    const [searchText, setSearchText] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('all');
    const [dateRange, setDateRange] = useState<[dayjs.Dayjs, dayjs.Dayjs] | null>(null);
    const [pagination, setPagination] = useState({
        current: 1,
        pageSize: 10,
        total: 0,
    });

    // Load sale bills
    const loadSaleBills = async (page = 1, pageSize = 10) => {
        try {
            setLoading(true);
            const params: any = {
                page,
                limit: pageSize,
                search: searchText || undefined,
                status: statusFilter === 'all' ? undefined : statusFilter,
            };

            if (dateRange) {
                params.startDate = dateRange[0].format('YYYY-MM-DD');
                params.endDate = dateRange[1].format('YYYY-MM-DD');
            }

            const response = await orderService.getAll(params);
            console.log(response)
            setSaleBills(response?.data);
            setPagination({
                current: response.page,
                pageSize: response.limit,
                total: response.total,
            });
        } catch (error) {
            message.error('Failed to load orders');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadSaleBills();
    }, [searchText, statusFilter, dateRange]);

    // Handle search
    const handleSearch = (value: string) => {
        setSearchText(value);
        setPagination(prev => ({ ...prev, current: 1 }));
    };

    // Handle status filter
    const handleStatusFilter = (value: string) => {
        setStatusFilter(value);
        setPagination(prev => ({ ...prev, current: 1 }));
    };

    // Handle date range filter
    const handleDateRangeChange = (dates: any) => {
        setDateRange(dates);
        setPagination(prev => ({ ...prev, current: 1 }));
    };

    // Handle table pagination
    const handleTableChange = (pagination: any) => {
        loadSaleBills(pagination.current, pagination.pageSize);
    };

    // Delete sale bill
    const handleDeleteOrder = async (id: string) => {
        try {
            await orderService.delete(id);
            message.success('Order deleted successfully');
            loadSaleBills();
        } catch (error: any) {
            message.error(error.response?.data?.error || 'Failed to delete order');
        }
    };
    

    // Table columns
    const columns = [
        {
            title: 'Order ID',
            dataIndex: 'orderId',
            key: 'orderId',
            render: (orderId: string) => (
                <Text strong className="text-blue-600">
                    #{orderId}
                </Text>
            ),
        },
        {
            title: 'Product Name',
            dataIndex: 'productId',
            key: 'productId',
            render: (productId: any) => (
                <Text strong className="">
                    {productId?.name}
                </Text>
            ),
        },
        {
            title: 'Customer',
            key: 'customer',
            render: (record: Order) => (
                <div className="flex items-center space-x-3">
                    <Avatar icon={<UserOutlined />} className="bg-green-500" />
                    <div>
                        <div className="font-medium">{record?.user?.name}</div>
                        {/* {record?.user?.phone && (
                            <div className="text-sm text-gray-500">{record?.user?.phone}</div>
                        )} */}
                    </div>
                </div>
            ),
        },
        {
            title: 'Order Date',
            dataIndex: 'createdAt',
            key: 'createdAt',
            render: (createdAt: string) => (
                <Text>
                    {dayjs(createdAt).format('DD/MM/YYYY')}
                </Text>
            ),
        },
        {
            title: 'Items',
            key: 'items',
            render: (record: Order) => (
                <div>
                    <div className="font-medium">{record?.quantity} items</div>
                    <div className="text-sm text-gray-500">
                        {/* {record.items.reduce((sum, item) => sum + item.quantity, 0)} units */}
                    </div>
                </div>
            ),
        },
        {
            title: 'Total Amount',
            dataIndex: 'totalAmount',
            key: 'totalAmount',
            render: (totalAmount: number) => (
                <div className="flex items-center">
                    <Text strong className="text-green-600">
                        ₹{totalAmount.toFixed(2)}
                    </Text>
                </div>
            ),
        },
        {
            title: 'Status',
            dataIndex: 'orderStatus',
            key: 'orderStatus',
            render: (orderStatus: string) => (
                <Badge
                    status={orderStatus === 'paid' ? 'success' : orderStatus === 'cancelled' ? 'error' : 'default'}
                    text={orderStatus === 'paid' ? 'Paid' : orderStatus === 'cancelled' ? 'Cancelled' : 'Pending'}
                />
            ),
        },
        // {
        //     title: 'Created By',
        //     key: 'createdBy',
        //     render: (record: Order) => (
        //         <Text type="secondary">
        //             {record?.user?.name}
        //         </Text>
        //     ),
        // },
        {
            title: 'Actions',
            key: 'actions',
            render: (record: SaleBill) => (
                <Space size="small">
                    <Tooltip title="View Details">
                        <Button
                            type="text"
                            icon={<EyeOutlined />}
                            onClick={() => navigate(`/order/${record._id}`)}
                            className="text-blue-600 hover:text-blue-800"
                        />
                    </Tooltip>
                    {/* <Tooltip title="Edit Sale Bill">
                        <Button
                            type="text"
                            icon={<EditOutlined />}
                            onClick={() => navigate(`/sale-bills/edit/${record._id}`)}
                            className="text-green-600 hover:text-green-800"
                        />
                    </Tooltip> */}
                    <Popconfirm
                        title="Delete Order"
                        description="Are you sure you want to delete this order? This action cannot be undone."
                        onConfirm={() => handleDeleteOrder(record.  _id)}
                        okText="Yes, Delete"
                        cancelText="Cancel"
                        okType="danger"
                    >
                        <Tooltip title="Delete Order">
                            <Button
                                type="text"
                                icon={<DeleteOutlined />}
                                className="text-red-600 hover:text-red-800"
                            />
                        </Tooltip>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div className="p-6">
            <div className="mb-6">
                <div className="flex justify-between items-center mb-4">
                    <Title level={2} className="mb-0">
                       Orders
                    </Title>
                    {/* <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={() => navigate('/sale-bills/create')}
                    >
                        Create Sale Bill
                    </Button> */}
                </div>

                <Card>
                    <div className="flex justify-between items-center mb-4">
                        <div className="flex space-x-4">
                            <Input
                                placeholder="Search by bill number, customer..."
                                prefix={<SearchOutlined />}
                                value={searchText}
                                onChange={(e) => handleSearch(e.target.value)}
                                style={{ width: 300 }}
                                allowClear
                            />
                            <Select
                                value={statusFilter}
                                onChange={handleStatusFilter}
                                style={{ width: 120 }}
                            >
                                <Option value="all">All Status</Option>
                                <Option value="paid">Paid</Option>
                                <Option value="cancelled">Cancelled</Option>
                            </Select>
                            <RangePicker
                                value={dateRange}
                                onChange={handleDateRangeChange}
                                placeholder={['Start Date', 'End Date']}
                                format="DD/MM/YYYY"
                            />
                        </div>
                        <Button
                            icon={<ReloadOutlined />}
                            onClick={() => loadSaleBills()}
                            loading={loading}
                        >
                            Refresh
                        </Button>
                    </div>

                    <Table
                        columns={columns}
                        dataSource={saleBills}
                        rowKey="_id"
                        loading={loading}
                        pagination={{
                            current: pagination.current,
                            pageSize: pagination.pageSize,
                            total: pagination.total,
                            showSizeChanger: true,
                            showQuickJumper: true,
                            showTotal: (total, range) =>
                                `${range[0]}-${range[1]} of ${total} sale bills`,
                        }}
                        onChange={handleTableChange}
                        scroll={{ x: 1200 }}
                    />
                </Card>
            </div>
        </div>
    );
};

export default Orders;
