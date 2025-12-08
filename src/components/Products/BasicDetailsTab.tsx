import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Card,
  Button,
  Form,
  Input,
  Select,
  Switch,
  Row,
  Col,
  message,
  InputNumber,
} from "antd";
import { SaveOutlined } from "@ant-design/icons";
import { productTypeService, productBrandService } from "../../services";
import type {
  ProductType,
  ProductTypeCategory,
  ProductBrand,
} from "../../types";
import { ATTRIBUTE_FIELD_TYPES } from "../../constants/attributeConfigs";
import VariantsTab from "./VariantsTab";

const { TextArea } = Input;

interface BasicDetailsTabProps {
  saving: boolean;
  onBasicProductSave: (formData: any, variants?: any[]) => void;
  initialValues?: any;
  onDifferentiatorsChange?: (differentiators: string[]) => void;
  onValidateVariants?: (
    validateFn: () => Promise<{ isValid: boolean; errors: string[] }>
  ) => void;
}

const BasicDetailsTab: React.FC<BasicDetailsTabProps> = ({
  saving,
  onBasicProductSave,
  initialValues,
  onDifferentiatorsChange,
}) => {
  const [form] = Form.useForm();

  // Internal state for dropdown data
  const [loading, setLoading] = useState(false);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [isDifferentiator, setisDifferentiator] = useState(false);
  const [isSubmit, setisSubmit] = useState(false);
  const [differentiator, setDifferentiator] = useState<string[]>([]);
  const [variantsData, setVariantsData] = useState<any[]>([]);
  const validateVariantsFnRef = React.useRef<
    (() => Promise<{ isValid: boolean; errors: string[] }>) | null
  >(null);
  const [productTypes, setProductTypes] = useState<ProductType[]>([]);

  const handleVariantsChange = useCallback((variants: any[]) => {
    setVariantsData(variants);
  }, []);

  const handleValidateVariants = useCallback(
    (validateFn: () => Promise<{ isValid: boolean; errors: string[] }>) => {
      validateVariantsFnRef.current = validateFn;
    },
    []
  );
  const [productTypeCategories, setProductTypeCategories] = useState<
    ProductTypeCategory[]
  >([]);
  const [productBrands, setProductBrands] = useState<ProductBrand[]>([]);
  const [selectedProductType, setSelectedProductType] = useState<string>("");

  const loadDropdownData = useCallback(async () => {
    // Prevent multiple API calls if data is already loaded
    if (dataLoaded) return;

    try {
      setLoading(true);
      const [types, brands] = await Promise.all([
        productTypeService.getAll(),
        productBrandService.getAll(),
      ]);
      setProductTypes(types);
      setProductBrands(brands);
      setDataLoaded(true);
    } catch (error) {
      message.error("Failed to load dropdown data");
    } finally {
      setLoading(false);
    }
  }, [dataLoaded]);

  // Load categories for a product type (without clearing the form)
  const loadCategoriesForProductType = useCallback(
    async (productTypeId: string) => {
      if (productTypeId) {
        try {
          const categories = await productTypeService.getAllCategories(
            productTypeId
          );
          setProductTypeCategories(categories);
        } catch (error) {
          message.error("Failed to load product categories");
        }
      } else {
        setProductTypeCategories([]);
      }
    },
    []
  );

  // Handle product type change (for user interactions)
  const handleProductTypeChange = useCallback(
    async (value: string) => {
      setSelectedProductType(value);
      form.setFieldsValue({ productTypeCategory: undefined });
      await loadCategoriesForProductType(value);
    },
    [form, loadCategoriesForProductType]
  );

  // Load dropdown data on component mount
  useEffect(() => {
    loadDropdownData();
  }, [loadDropdownData]);

  // Set initial values when component mounts or initialValues change
  useEffect(() => {
    const setInitialValues = async () => {
      if (initialValues && dataLoaded) {
        // Set the selected product type first to enable category loading
        if (initialValues.productType) {
          setSelectedProductType(initialValues.productType);
          setisDifferentiator(initialValues.isDifferentiator);
          console.log(initialValues);
          setDifferentiator(initialValues?.differentiator || []);
          // Load categories for the initial product type (without clearing form)
          await loadCategoriesForProductType(initialValues.productType);
        }

        // Set all form values after categories are loaded
        form.setFieldsValue(initialValues);
      }
    };

    setInitialValues();
  }, [initialValues, form, dataLoaded, loadCategoriesForProductType]);

  const handleSave = async () => {
    if (isDifferentiator && differentiator.length == 0) {
      return;
    }
    try {
      setisSubmit(true);
      const formData = await form.validateFields();

      if (
        variantsData &&
        variantsData.length > 0 &&
        validateVariantsFnRef.current
      ) {
        const validation = await validateVariantsFnRef.current();
        if (!validation.isValid) {
          // validation.errors.forEach((error: string) => {
          //   message.error(error);
          // });
          message.error("Please complete all variant details before saving");
          setisSubmit(false);
          return;
        }
      }

      // Pass variants data along with form data
      onBasicProductSave(
        { ...formData, isDifferentiator, differentiator },
        variantsData
      );
    } catch (error: any) {
      // Form validation error - Ant Design will show the errors
    }
  };
  return (
    <div className="space-y-6">
      <Form
        form={form}
        layout="vertical"
        initialValues={initialValues || { isActive: true }}
      >
        <Card title="Basic Product Information" className="mb-6 text-left">
          <Row gutter={16} align="top">
            <Col span={12}>
              <Form.Item
                name="name"
                label={<span className="font-semibold">Product Name</span>}
                rules={[
                  { required: true, message: "Please enter product name" },
                ]}
              >
                <Input placeholder="Enter product name" className="text-left" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="productBrand"
                label={<span className="font-semibold">Product Brand</span>}
                rules={[
                  { required: true, message: "Please select product brand" },
                ]}
              >
                <Select
                  placeholder="Select product brand"
                  loading={loading}
                  className="text-left"
                >
                  {productBrands.map((brand) => (
                    <Select.Option key={brand._id} value={brand._id}>
                      {brand.name}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16} align="top">
            <Col span={12}>
              <Form.Item
                name="productType"
                label={<span className="font-semibold">Product Type</span>}
                rules={[
                  { required: true, message: "Please select product type" },
                ]}
              >
                <Select
                  placeholder="Select product type"
                  onChange={handleProductTypeChange}
                  loading={loading}
                  className="text-left"
                >
                  {productTypes.map((type) => (
                    <Select.Option key={type._id} value={type._id}>
                      {type.name}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="productTypeCategory"
                label={<span className="font-semibold">Product Category</span>}
                rules={[
                  { required: true, message: "Please select product category" },
                ]}
              >
                <Select
                  placeholder="Select product category"
                  loading={loading}
                  disabled={!selectedProductType}
                  className="text-left"
                >
                  {productTypeCategories
                    .filter(
                      (category) =>
                        !selectedProductType ||
                        category.productType === selectedProductType
                    )
                    .map((category) => (
                      <Select.Option key={category._id} value={category._id}>
                        {category.name}
                      </Select.Option>
                    ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16} align="top">
            <Col span={12}>
              <Form.Item
                name="currentPrice"
                label={<span className="font-semibold">Retail Price (₹)</span>}
                rules={[{ required: true, message: "Please enter price" }]}
              >
                <InputNumber
                  placeholder="Enter price"
                  className="text-left w-full"
                  min={0}
                  prefix="₹"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="currentCost"
                label={<span className="font-semibold">Cost Price (₹)</span>}
              >
                <InputNumber
                  placeholder="Enter cost price"
                  className="text-left w-full"
                  min={0}
                  prefix="₹"
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="description"
            label={<span className="font-semibold">Description</span>}
          >
            <TextArea
              rows={4}
              placeholder="Enter product description"
              className="text-left"
            />
          </Form.Item>

          <Form.Item
            name="isActive"
            label={<span className="font-semibold">Status</span>}
            valuePropName="checked"
          >
            <Switch checkedChildren="Active" unCheckedChildren="Inactive" />
          </Form.Item>
          <Form.Item
            name="isDifferentiator"
            label={
              <span className="font-semibold">Is there Differentiators ?</span>
            }
            valuePropName="checked"
          >
            <Switch
              onChange={(e) => setisDifferentiator(e)}
              checkedChildren="Yes"
              unCheckedChildren="No"
            />
          </Form.Item>

          {!!isDifferentiator && (
            <Form.List name={"differentiator"}>
              {(attributeFields, { add: addAttribute }) => (
                <>
                  <Select
                    placeholder="Add attribute"
                    size="small"
                    style={{ width: "50%" }}
                    value={differentiator}
                    onChange={(e: string[]) => {
                      setDifferentiator(e);
                      // if (onDifferentiatorsChange) {
                      //   onDifferentiatorsChange(e);
                      // }
                    }}
                    mode="multiple"
                    allowClear
                  >
                    {Object.entries(ATTRIBUTE_FIELD_TYPES).map(
                      ([key, label]) => (
                        <Select.Option key={key} value={label}>
                          {label}
                        </Select.Option>
                      )
                    )}
                  </Select>

                  {isDifferentiator &&
                    differentiator?.length == 0 &&
                    isSubmit && (
                      <p className="text-[#ff4d4f]">
                        {" "}
                        Please Select Differentiator
                      </p>
                    )}
                </>
              )}
            </Form.List>
          )}
          {!initialValues?.productTypeCategory && (
            <VariantsTab
              productId={null}
              productVariants={variantsData.length > 0 ? variantsData : [{}]}
              onVariantsUpdate={() => {}}
              differentiators={differentiator}
              productName={form.getFieldValue("name")}
              onVariantsChange={handleVariantsChange}
              onValidateVariants={handleValidateVariants}
            />
          )}
          <div className="flex justify-end mt-5">
            <Button
              type="primary"
              icon={<SaveOutlined />}
              onClick={handleSave}
              loading={saving}
            >
              Save Product
            </Button>
          </div>
        </Card>
      </Form>
    </div>
  );
};

export default BasicDetailsTab;
