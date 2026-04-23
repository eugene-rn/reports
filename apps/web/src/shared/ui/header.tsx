import { Link, useLocation } from "@tanstack/react-router";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@reports/ui/components/navigation-menu";
import { Logo } from "./logo";
import { ModeToggle } from "./mode-toggle";

const nav = [
  {
    title: "Отчеты",
    to: "/",
  },
  {
    title: "Шаблоны",
    to: "/templates",
  },
];

export const Header = () => {
  const { pathname } = useLocation();

  console.log(pathname);
  const getIsActive = (to: string) => {
    if (to === "/") return true;
    return pathname.startsWith(to);
  };

  return (
    <header className="w-full py-4 bg-background flex items-center justify-between max-w-7xl mx-auto">
      <Link to="/" className="grow-0">
        <Logo className="h-5 w-auto" />
      </Link>

      <NavigationMenu>
        <NavigationMenuList>
          {nav.map((item) => (
            <NavigationMenuItem key={item.to}>
              <NavigationMenuLink
                active={getIsActive(item.to)}
                render={<Link to={item.to} />}
                className={navigationMenuTriggerStyle()}
              >
                {item.title}
              </NavigationMenuLink>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>

      <ModeToggle />
    </header>
  );
};
