# Static files on unprivileged nginx (port 8080, uid 101), so it runs with a
# read-only root filesystem and no capabilities. Nothing to build: src/ is
# served as is.
FROM docker.io/nginxinc/nginx-unprivileged:alpine
LABEL org.opencontainers.image.source=https://github.com/xavidiaz/radiototal
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY src/ /usr/share/nginx/html/
EXPOSE 8080
