"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { clearSession, createSession, homeForRole } from "@/lib/auth";

const loginInput = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export async function loginAction(formData: FormData) {
  const parsed = loginInput.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) redirect("/login?error=invalid");

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
    include: { merchant: true },
  });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) {
    redirect("/login?error=invalid");
  }

  await createSession({
    userId: user.id,
    name: user.name,
    role: user.role,
    merchantId: user.merchant?.id ?? null,
  });
  redirect(homeForRole(user.role));
}

const registerInput = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email(),
  password: z.string().min(10).max(128),
  address: z.string().trim().min(3).max(160),
  city: z.string().trim().min(2).max(80),
});

export async function registerAction(formData: FormData) {
  const parsed = registerInput.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    address: formData.get("address"),
    city: formData.get("city"),
  });
  if (!parsed.success) redirect("/register?error=invalid");

  const email = parsed.data.email.toLowerCase();
  if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) {
    redirect("/register?error=exists");
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email,
      passwordHash,
      role: "CUSTOMER",
      addresses: {
        create: {
          label: "Home",
          line1: parsed.data.address,
          city: parsed.data.city,
          isDefault: true,
        },
      },
    },
  });
  await createSession({
    userId: user.id,
    name: user.name,
    role: user.role,
    merchantId: null,
  });
  redirect("/");
}

export async function logoutAction() {
  await clearSession();
  redirect("/");
}
