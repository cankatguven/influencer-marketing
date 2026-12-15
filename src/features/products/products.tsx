"use client";
import {
  Badge,
  Button,
  ButtonLink,
  Card,
  Empty,
  Field,
  Icon,
  Input,
  Metric,
  Modal,
  PageHead,
  Textarea,
} from "@/components/ui";
import { Select } from "@/components/ui/select";
import { productCategories, productImage, useImagery } from "@/lib/imagery";
import { price, uid, type Product } from "@/lib/model";
import { useStore } from "@/lib/store";
import { useState } from "react";

const defaultCategory: Record<string, string> = {
  essential: "Beauty",
  ritual: "Skincare",
  atelier: "Style",
  circuit: "Technology",
  kinetic: "Sports & fitness",
  harvest: "Food & drink",
};

export function Products() {
  const { tenant, campaigns, updateTenant, has, log, toast } = useStore();
  const imagery = useImagery();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const products = tenant.products;
  const categories = productCategories as readonly string[];
  const editable = has("settings");
  const measured = products.filter((p) => p.trend !== 0);
  const average = measured.length
    ? Math.round(measured.reduce((n, p) => n + p.trend, 0) / measured.length)
    : 0;

  const mean = products.reduce((n, p) => n + p.price, 0) / products.length;
  const averagePrice = products.every((p) => Number.isInteger(p.price))
    ? Math.round(mean)
    : mean;

  function create() {
    setProduct({
      id: uid(),
      name: "",
      category: defaultCategory[tenant.theme] ?? "Other",
      price: 0,
      trend: 0,
      description: "",
    });
    setError("");
  }

  function save() {
    if (!product) return;
    if (
      !product.name.trim() ||
      !product.category.trim() ||
      product.description.trim().length < 10 ||
      !Number.isFinite(product.price) ||
      product.price < 0
    ) {
      setError(
        "Add a name, category, valid price and at least 10 characters of product context.",
      );
      return;
    }
    const exists = products.some((p) => p.id === product.id);
    updateTenant({
      products: exists
        ? products.map((p) => (p.id === product.id ? product : p))
        : [...products, product],
    });
    log("Products", exists ? "Product updated" : "Product added", product.name);
    setProduct(null);
    toast("Product catalogue updated.");
  }

  return (
    <>
      <PageHead
        eyebrow="YOUR CATALOGUE"
        title="Products worth talking about."
        description="The starting point for every idea, brief and creator match."
        actions={
          <Button icon="Plus" disabled={!editable} onClick={create}>
            Add product
          </Button>
        }
      />
      {products.length === 0 ? (
        <Empty
          title="Every campaign starts with a product."
          description="Add your first product and its approved claims to give campaigns and AI assistants the right context."
          icon="Package"
          action={
            <Button icon="Plus" disabled={!editable} onClick={create}>
              Add your first product
            </Button>
          }
        />
      ) : (
        <>
          <div className="products-metrics">
            <Metric
              label="Products"
              value={String(products.length)}
              icon="Package"
              sub="In your catalogue"
            />
            <Metric
              label="Average price"
              value={price(averagePrice)}
              icon="Wallet"
              sub="Across all products"
            />
            <Metric
              label="Sample interest"
              value={measured.length ? `${average > 0 ? "+" : ""}${average}%` : "—"}
              icon="TrendingUp"
              sub={
                measured.length
                  ? `Average across ${measured.length} measured`
                  : "Run Intelligence to measure"
              }
            />
          </div>
          <div className="product-grid">
            {products.map((p) => {
              const live = campaigns.filter((c) => c.productId === p.id).length;
              return (
                <Card as="article" className="product-card" key={p.id}>
                  <div className="product-photo">
                    <img src={imagery.product(p.id)} alt={p.name} />
                    <Badge tone="neutral">{p.category}</Badge>
                  </div>
                  <div className="product-body">
                    <div className="product-title">
                      <h3>{p.name}</h3>
                      <strong>{price(p.price)}</strong>
                    </div>
                    {p.details && (
                      <small className="product-details">{p.details}</small>
                    )}
                    <p>{p.description}</p>
                    <div className="product-meta">
                      <span className={p.trend > 0 ? "positive" : "muted"}>
                        <Icon
                          name={p.trend < 0 ? "TrendingDown" : "TrendingUp"}
                          size={13}
                        />
                        {p.trend === 0
                          ? "Interest not measured"
                          : `${p.trend > 0 ? "+" : ""}${p.trend}% sample interest`}
                      </span>
                      <span className="muted">
                        {live === 1 ? "1 campaign" : `${live} campaigns`}
                      </span>
                    </div>
                    <div className="product-actions">
                      <ButtonLink
                        variant="secondary"
                        size="sm"
                        href={`/campaigns/new?product=${p.id}`}
                      >
                        Plan a campaign
                      </ButtonLink>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={!editable}
                        aria-label={`Edit ${p.name}`}
                        onClick={() => {
                          setProduct({ ...p });
                          setError("");
                        }}
                      >
                        Edit
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
          <div className="knowledge-note products-note">
            <Icon name="Sparkles" size={20} />
            <p>
              <strong>Better context. Better suggestions.</strong>Your
              catalogue connects product signals, campaign briefs and creator
              content. Every recommendation starts here.
            </p>
          </div>
        </>
      )}
      <Modal
        open={!!product}
        onClose={() => setProduct(null)}
        title="Give your product a little context."
      >
        {product && (
          <>
            <div className="product-modal-photo">
              <img src={productImage(product)} alt="" />
              <span>Photo follows the category you choose.</span>
            </div>
            <Field label="Product name">
              <Input
                value={product.name}
                onChange={(e) =>
                  setProduct({ ...product, name: e.target.value })
                }
              />
            </Field>
            <div className="form-grid">
              <Field label="Category">
                <Select
                  value={product.category}
                  onChange={(e) =>
                    setProduct({ ...product, category: e.target.value })
                  }
                >
                  {!categories.includes(product.category) && (
                    <option>{product.category}</option>
                  )}
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Retail price (EUR)">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={product.price}
                  onChange={(e) =>
                    setProduct({ ...product, price: Number(e.target.value) })
                  }
                />
              </Field>
            </div>
            <Field label="Product facts & approved claims">
              <Textarea
                rows={4}
                value={product.description}
                onChange={(e) =>
                  setProduct({ ...product, description: e.target.value })
                }
              />
            </Field>
            {error && <p className="form-error">{error}</p>}
            <div className="dialog-actions">
              <Button variant="secondary" onClick={() => setProduct(null)}>
                Cancel
              </Button>
              <Button onClick={save}>Save product</Button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
