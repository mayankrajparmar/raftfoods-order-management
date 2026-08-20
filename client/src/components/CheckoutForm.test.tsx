import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CheckoutForm } from "./CheckoutForm";

describe("CheckoutForm", () => {
  it("blocks submission and shows errors when fields are empty", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CheckoutForm onSubmit={onSubmit} submitting={false} submitError={null} />);

    await user.click(screen.getByRole("button", { name: "Place order" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Name is required.")).toBeInTheDocument();
    expect(screen.getByText("Enter a full delivery address.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid phone number.")).toBeInTheDocument();
  });

  it("rejects an invalid phone number", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CheckoutForm onSubmit={onSubmit} submitting={false} submitError={null} />);

    await user.type(screen.getByLabelText("Full name"), "Riya Sharma");
    await user.type(screen.getByLabelText("Delivery address"), "221B Baker Street, Patna");
    await user.type(screen.getByLabelText("Phone number"), "not-a-phone");
    await user.click(screen.getByRole("button", { name: "Place order" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Enter a valid phone number.")).toBeInTheDocument();
  });

  it("submits the delivery details when the form is valid", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CheckoutForm onSubmit={onSubmit} submitting={false} submitError={null} />);

    await user.type(screen.getByLabelText("Full name"), "Riya Sharma");
    await user.type(screen.getByLabelText("Delivery address"), "221B Baker Street, Patna");
    await user.type(screen.getByLabelText("Phone number"), "+91 98765 43210");
    await user.click(screen.getByRole("button", { name: "Place order" }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Riya Sharma",
      address: "221B Baker Street, Patna",
      phone: "+91 98765 43210",
    });
  });

  it("disables the button and shows progress while submitting", () => {
    render(<CheckoutForm onSubmit={vi.fn()} submitting={true} submitError={null} />);

    const button = screen.getByRole("button", { name: "Placing order..." });
    expect(button).toBeDisabled();
  });

  it("surfaces a server-side error to the user", () => {
    render(
      <CheckoutForm onSubmit={vi.fn()} submitting={false} submitError="Order failed" />
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Order failed");
  });
});
