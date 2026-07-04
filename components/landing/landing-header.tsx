import Image from "next/image";
import Link from "next/link";
import { Button } from "../ui/button";

const navLinks = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  {
    label: "Support",
    href: "mailto:alexander@mirenta.ai?subject=Mirenta%20Support&body=Hi%2C%0A%0AI%20need%20help%20with%3A%0A",
  },
  { label: "About", href: "/about-us" },
];

const LandingHeader: React.FC = () => {
  return (
    <header
      data-menu-open="false"
      className="relative mx-auto flex h-[80px] w-full max-w-7xl items-center justify-between p-4 text-secondary-foreground"
    >
      <Link href={"/"}>
        <div className="flex items-center space-x-2">
          <Image
            src="/svgs/logo.svg"
            alt="Mirenta Logo"
            width={24}
            height={24}
            className="rounded-full"
          />
          <span className="font-medium">Mirenta</span>
        </div>
      </Link>

      <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-6 md:flex">
        {navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="flex items-center space-x-3">
        {/* <Button variant="ghost" asChild>
          <a href="/sign-in">Sign In</a>
          
        </Button> */}
        <Button asChild>
          <a
            href="https://tally.so/r/WOjVDa"
            target="_blank"
            rel="noopener noreferrer"
          >
            Book a Demo
          </a>
        </Button>
      </div>
    </header>
  );
};

export default LandingHeader;
