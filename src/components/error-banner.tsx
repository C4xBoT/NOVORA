const messages: Record<string, string> = {
  invalid: "That email or password did not match.",
  exists: "An account with that email already exists.",
  "invalid-cart": "Your cart was empty or invalid. Please try again.",
  unavailable: "One or more items are no longer available.",
  "single-merchant": "A checkout can only contain items from one shop.",
  address: "Choose a valid delivery address.",
  stock: "Some items no longer have enough stock. Please review your cart.",
  "invalid-product": "Check the product details and try again.",
  "product-not-found": "That product could not be updated.",
  "invalid-assignment": "Choose an order and a driver.",
  "invalid-driver": "That account is not a delivery driver.",
  "order-not-assignable": "Only orders ready for pickup can be assigned.",
  "merchant-not-found": "That merchant could not be found.",
  "order-not-found": "That order could not be found.",
  "forbidden-transition": "You are not allowed to make that order update.",
  "invalid-transition": "That order update was invalid.",
  "cannot-cancel": "Only newly placed orders can be cancelled.",
};

export function ErrorBanner({ code }: { code?: string }) {
  if (!code) return null;
  return (
    <p className="notice notice-error" role="alert">
      {messages[code] ?? "That action could not be completed. Please try again."}
    </p>
  );
}
