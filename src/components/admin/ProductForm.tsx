"use client";

import { useActionState } from "react";
import type { AdminProductState } from "@/actions/admin/product.actions";

type CategoryOption = { id: string; name: string };

type ProductDefaults = {
  id?: string;
  name?: string;
  slug?: string;
  description?: string;
  priceYuan?: string;
  stock?: string;
  categoryId?: string;
  imageUrl?: string;
  status?: string;
};

type Props = {
  action: (prevState: AdminProductState, formData: FormData) => Promise<AdminProductState>;
  categories: CategoryOption[];
  defaults?: ProductDefaults;
  submitText: string;
};

const initialState: AdminProductState = {};

const fieldClass = "rounded border px-3 py-2 text-sm disabled:bg-zinc-100";
const labelClass = "text-sm text-zinc-500";

export default function ProductForm({ action, categories, defaults, submitText }: Props) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-lg border bg-white p-6">
      {defaults?.id && <input type="hidden" name="id" value={defaults.id} />}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className={labelClass}>
          商品名称
        </label>
        <input
          id="name"
          name="name"
          type="text"
          maxLength={80}
          defaultValue={defaults?.name ?? ""}
          disabled={pending}
          className={fieldClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="slug" className={labelClass}>
          slug（URL 标识，小写字母/数字/短横线）
        </label>
        <input
          id="slug"
          name="slug"
          type="text"
          maxLength={80}
          defaultValue={defaults?.slug ?? ""}
          disabled={pending}
          className={fieldClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="description" className={labelClass}>
          商品描述
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          maxLength={500}
          defaultValue={defaults?.description ?? ""}
          disabled={pending}
          className={fieldClass}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="priceYuan" className={labelClass}>
            价格（元）
          </label>
          <input
            id="priceYuan"
            name="priceYuan"
            type="number"
            step="0.01"
            min="0.01"
            defaultValue={defaults?.priceYuan ?? ""}
            disabled={pending}
            className={fieldClass}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="stock" className={labelClass}>
            库存（件）
          </label>
          <input
            id="stock"
            name="stock"
            type="number"
            step="1"
            min="0"
            defaultValue={defaults?.stock ?? "0"}
            disabled={pending}
            className={fieldClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="categoryId" className={labelClass}>
            所属分类
          </label>
          <select
            id="categoryId"
            name="categoryId"
            defaultValue={defaults?.categoryId ?? ""}
            disabled={pending}
            className={fieldClass}
          >
            <option value="">请选择分类</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="status" className={labelClass}>
            上架状态
          </label>
          <select
            id="status"
            name="status"
            defaultValue={defaults?.status ?? "ACTIVE"}
            disabled={pending}
            className={fieldClass}
          >
            <option value="ACTIVE">已上架</option>
            <option value="DRAFT">草稿</option>
            <option value="ARCHIVED">已下架</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="imageUrl" className={labelClass}>
          图片地址（可留空）
        </label>
        <input
          id="imageUrl"
          name="imageUrl"
          type="text"
          maxLength={500}
          defaultValue={defaults?.imageUrl ?? ""}
          disabled={pending}
          className={fieldClass}
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-sky-600 px-6 py-3 text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
      >
        {pending ? "保存中…" : submitText}
      </button>

      {state.error && <p className="text-sm text-rose-600">{state.error}</p>}
    </form>
  );
}