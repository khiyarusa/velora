import { getSettings } from "@/lib/settings";
import { SHIPPING_METHODS, type ShippingMethod } from "@/lib/constants";

export type ShippingOption = {
  id: ShippingMethod;
  label: string;
  days: string;
  price: number;
};

export async function getShippingMethods(): Promise<Record<ShippingMethod, ShippingOption>> {
  const settings = await getSettings();
  const standard = Number(settings["shipping.standard"]) || 49_000;
  const express = Number(settings["shipping.express"]) || 89_000;
  return {
    standard: {
      id: "standard",
      label: SHIPPING_METHODS.standard.label,
      days: settings["shipping.standardDays"] || SHIPPING_METHODS.standard.days,
      price: standard,
    },
    express: {
      id: "express",
      label: SHIPPING_METHODS.express.label,
      days: settings["shipping.expressDays"] || SHIPPING_METHODS.express.days,
      price: express,
    },
  };
}
