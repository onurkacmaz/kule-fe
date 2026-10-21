const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

function isIpv6(value: string): boolean {
  if (!/^[0-9a-f:.]+$/i.test(value) || !value.includes(":")) {
    return false;
  }

  try {
    // The URL parser validates IPv6 literals.
    return new URL(`http://[${value}]/`).hostname.length > 0;
  } catch {
    return false;
  }
}

/** An IPv4/IPv6 address or CIDR range, as the API accepts for allow-lists. */
export function isIpOrCidr(value: string): boolean {
  const [address, bits, extra] = value.split("/");

  if (extra !== undefined || !address) {
    return false;
  }

  const v4 = IPV4.test(address);
  const v6 = !v4 && isIpv6(address);

  if (!v4 && !v6) {
    return false;
  }

  if (bits === undefined) {
    return true;
  }

  if (!/^\d+$/.test(bits)) {
    return false;
  }

  return Number(bits) <= (v4 ? 32 : 128);
}
