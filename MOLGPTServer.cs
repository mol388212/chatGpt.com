using System;
using System.IO;
using System.Net;

class MOLGPTServer
{
    static void Main()
    {
        string root = Directory.GetCurrentDirectory();
        string prefix = "http://localhost:5500/";

        HttpListener server = new HttpListener();
        server.Prefixes.Add(prefix);

        try
        {
            server.Start();
            Console.WriteLine("MOLGPT SERVER ONLINE!");
            Console.WriteLine(prefix);
            Console.WriteLine("Project: " + root);
            Console.WriteLine("Press Ctrl+C to stop.");

            while (server.IsListening)
            {
                HttpListenerContext context = server.GetContext();

                try
                {
                    string path = Uri.UnescapeDataString(
                        context.Request.Url.AbsolutePath.TrimStart('/')
                    );

                    if (String.IsNullOrWhiteSpace(path))
                    path = "index.html";

                    string file = Path.GetFullPath(
                        Path.Combine(root, path.Replace('/', Path.DirectorySeparatorChar))
                    );

                    if (!file.StartsWith(
                        root + Path.DirectorySeparatorChar,
                        StringComparison.OrdinalIgnoreCase))
                    {
                        context.Response.StatusCode = 403;
                    }
                    else if (!File.Exists(file))
                    {
                        context.Response.StatusCode = 404;
                        Console.WriteLine("NOT FOUND: " + path);
                    }
                    else
                    {
                        string ext = Path.GetExtension(file).ToLowerInvariant();

                        context.Response.ContentType =
                            ext == ".html" ? "text/html; charset=utf-8" :
                            ext == ".js" ? "application/javascript; charset=utf-8" :
                            ext == ".css" ? "text/css; charset=utf-8" :
                            ext == ".geojson" ? "application/geo+json; charset=utf-8" :
                            "application/octet-stream";

                        using (FileStream stream = File.OpenRead(file))
                        {
                            context.Response.ContentLength64 = stream.Length;
                            stream.CopyTo(context.Response.OutputStream);
                        }

                        Console.WriteLine("200 OK: " + path);
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine("REQUEST ERROR: " + ex.Message);
                    context.Response.StatusCode = 500;
                }
                finally
                {
                    context.Response.Close();
                }
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine("SERVER ERROR: " + ex.Message);
        }
        finally
        {
            if (server.IsListening)
                server.Stop();

            server.Close();
        }
    }
}