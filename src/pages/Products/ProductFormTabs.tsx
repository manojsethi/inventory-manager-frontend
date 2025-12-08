import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Typography, message } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import { productService } from "../../services";
import BasicDetailsTab from "../../components/Products/BasicDetailsTab";

// Helper function to validate variants
const validateVariants = (
  variants: any[],
  requiredDifferentiators: string[] = []
): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];

  if (!variants || variants.length === 0) {
    return { isValid: true, errors: [] };
  }

  const unsavedVariants = variants.filter((v) => !v._id);

  if (unsavedVariants.length === 0) {
    return { isValid: true, errors: [] };
  }

  // Validate each unsaved variant
  unsavedVariants.forEach((variant, index) => {
    const variantNumber = index + 1;

    // Check if variant name is filled
    if (!variant.name || variant.name.trim() === "") {
      errors.push(`Variant ${variantNumber}: Name is required`);
    }

    if (requiredDifferentiators && requiredDifferentiators.length > 0) {
      const attributeGroups = variant.attributeGroups || [];
      const variantDifferentiatorLabels: string[] = [];

      attributeGroups.forEach((group: any) => {
        if (group.attributes) {
          group.attributes.forEach((attr: any) => {
            if (attr.isDifferentiator && attr.label) {
              variantDifferentiatorLabels.push(attr.label);
            }
          });
        }
      });

      const missingDifferentiators = requiredDifferentiators.filter(
        (label) => !variantDifferentiatorLabels.includes(label)
      );

      if (missingDifferentiators.length > 0) {
        errors.push(
          `Variant ${variantNumber}: Missing required differentiators: ${missingDifferentiators.join(
            ", "
          )}`
        );
      }

      // Check if differentiator values are filled
      requiredDifferentiators.forEach((requiredLabel) => {
        let found = false;
        attributeGroups.forEach((group: any) => {
          if (group.attributes) {
            group.attributes.forEach((attr: any) => {
              if (
                attr.isDifferentiator &&
                attr.label === requiredLabel &&
                attr.value !== undefined &&
                attr.value !== null &&
                attr.value !== ""
              ) {
                found = true;
              }
            });
          }
        });
        if (!found) {
          errors.push(
            `Variant ${variantNumber}: Value for differentiator "${requiredLabel}" is required`
          );
        }
      });
    }
  });

  return {
    isValid: errors.length === 0,
    errors,
  };
};

const { Title } = Typography;

interface ProductFormTabsProps {
  // This component will be used for new product creation only
}

const ProductFormTabs: React.FC<ProductFormTabsProps> = () => {
  const navigate = useNavigate();

  // State management
  const [saving, setSaving] = useState(false);

  // Handle basic product save
  const handleBasicProductSave = async (
    formData: any,
    variants: any[] = []
  ) => {
    try {
      setSaving(true);

      // Validate variants before creating product
      const variantValidation = validateVariants(
        variants,
        formData.differentiator || []
      );

      if (!variantValidation.isValid) {
        // variantValidation.errors.forEach((error) => {
        //   message.error(error);
        // });
        message.error(
          "Please complete all variant details before saving the product"
        );
        setSaving(false);
        return;
      }

      // Create basic product data (without variants)
      const basicProductData = {
        name: formData.name,
        description: formData.description,
        productType: formData.productType,
        productTypeCategory: formData.productTypeCategory,
        productBrand: formData.productBrand,
        isActive: formData.isActive,
        currentPrice: formData.currentPrice,
        currentCost: formData.currentCost,
        differentiator: formData.differentiator || [],
        isDifferentiator: formData.isDifferentiator || false,
        variants: [], // Empty variants array for basic product
      };

      // Step 1: Create product first
      const product = await productService.create(basicProductData);
      message.success("Product created successfully");

      // Step 2: Add variants if any
      if (variants && variants.length > 0) {
        const unsavedVariants = variants.filter((v) => !v._id);

        if (unsavedVariants.length > 0) {
          message.info(`Adding ${unsavedVariants.length} variant(s)...`);

          // Add each variant sequentially
          for (const variant of unsavedVariants) {
            try {
              // Prepare variant data (exclude temporary id, but keep all other fields)
              const { id, _id, ...variantData } = variant;

              // Ensure variant has required fields
              const preparedVariantData = {
                name: variantData.name || "",
                description: variantData.description || "",
                currentPrice: variantData.currentPrice || 0,
                currentCost: variantData.currentCost || 0,
                images: variantData.images || [],
                attributeGroups: variantData.attributeGroups || [],
                ...variantData,
              };

              await productService.addVariant(product._id, preparedVariantData);
            } catch (error) {
              console.error("Failed to add variant:", error);
              message.warning(
                `Failed to add variant: ${variant.name || "Unnamed"}`
              );
            }
          }

          message.success("All variants added successfully");
        }
      }

      // Redirect to product detail page
      navigate(`/products/edit/${product._id}`);
    } catch (error) {
      console.error("Error creating product:", error);
      message.error("Failed to save product details");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <Title level={2} className="mb-0">
          Create New Product
        </Title>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate("/products")}
        >
          Back to Products
        </Button>
      </div>

      <BasicDetailsTab
        saving={saving}
        onBasicProductSave={handleBasicProductSave}
      />
    </div>
  );
};

export default ProductFormTabs;
