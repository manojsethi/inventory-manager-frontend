import React, { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button, Typography, message, Tabs, Spin } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { productService } from "../../services";
import BasicDetailsTab from "../../components/Products/BasicDetailsTab";
import VariantsTab from "../../components/Products/VariantsTab";

const { Title } = Typography;

interface ProductDetailProps {}

const ProductDetail: React.FC<ProductDetailProps> = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<any>(null);
  const [variants, setVariants] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("1");
  const [differentiators, setDifferentiators] = useState<string[]>([]);

  const loadProduct = useCallback(async () => {
    try {
      setLoading(true);
      const productData = await productService.getById(id!);
      setProduct(productData);

      const variantsData = await productService.getProductVariants(id!);
      setVariants(variantsData || []);

      if ((productData as any).differentiator) {
        setDifferentiators((productData as any).differentiator);
      } else if (productData.differentiators?.attributes) {
        setDifferentiators(productData.differentiators.attributes);
      }
    } catch (error) {
      message.error("Failed to load product");
      navigate("/products");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  // Load product data
  useEffect(() => {
    if (id) {
      loadProduct();
    }
  }, [id, loadProduct]);

  const handleBasicProductSave = async (formData: any) => {
    try {
      const updatedProduct = await productService.update(id!, formData);
      setProduct(updatedProduct);
      if (formData.differentiator) {
        setDifferentiators(formData.differentiator);
      }
      message.success("Product updated successfully");
    } catch (error) {
      message.error("Failed to update product");
    }
  };

  const handleDifferentiatorsChange = (newDifferentiators: string[]) => {
    setDifferentiators(newDifferentiators);
    console.log(newDifferentiators);
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <Spin size="large" />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="p-6">
        <div className="text-center">
          <Title level={3}>Product not found</Title>
          <Button onClick={() => navigate("/products")}>
            Back to Products
          </Button>
        </div>
      </div>
    );
  }

  // Transform product data for form compatibility
  const getFormInitialValues = () => {
    if (!product) return null;

    return {
      name: product.name,
      description: product.description,
      productType: product.productType?._id,
      productTypeCategory: product.productTypeCategory?._id,
      productBrand: product.productBrand?._id,
      isActive: product.isActive,
      currentCost: product.currentCost,
      currentPrice: product.currentPrice,
      differentiator:
        (product as any)?.differentiator || product?.differentiators,
      isDifferentiator: product?.isDifferentiator,
    };
  };

  const BasicDetailsTabContent = () => (
    <BasicDetailsTab
      saving={false}
      onBasicProductSave={handleBasicProductSave}
      initialValues={getFormInitialValues()}
      onDifferentiatorsChange={handleDifferentiatorsChange}
      key={product?._id}
    />
  );

  const fetchVariantsById = async () => {
    if (!product._id) {
      message.error("Product ID is required to fetch variants");
      return;
    }

    try {
      const fetchedVariants = await productService.getVariantsById(product._id);
      setVariants(fetchedVariants);
    } catch (error) {
      console.error("Error fetching variants:", error);
      message.error("Failed to load variants");
    } finally {
    }
  };

  const VariantsTabContent = () => (
    <VariantsTab
      productId={product._id}
      productVariants={variants}
      onVariantsUpdate={fetchVariantsById}
      differentiators={
        differentiators.length > 0
          ? differentiators
          : (product as any).differentiator ||
            product?.differentiators?.attributes ||
            []
      }
      productName={product.name}
    />
  );

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <Title level={2} className="mb-0">
          {product.name}
        </Title>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate("/products")}
        >
          Back to Products
        </Button>
      </div>

      <BasicDetailsTabContent />
      <VariantsTabContent />
      {/* <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: "1",
            label: "Basic Details",
            children: <BasicDetailsTabContent />,
          },
          {
            key: "2",
            label: "Variants",
            children: <VariantsTabContent />,
          },
        ]}
      /> */}
    </div>
  );
};

export default ProductDetail;
