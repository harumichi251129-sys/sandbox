import javafx.application.Application;
import javafx.concurrent.Worker;
import javafx.scene.Scene;
import javafx.scene.control.Alert;
import javafx.scene.control.Button;
import javafx.scene.control.ButtonType;
import javafx.scene.control.TextInputDialog;
import javafx.scene.image.Image;
import javafx.scene.web.WebEngine;
import javafx.scene.web.WebView;
import javafx.stage.Stage;

import java.net.URI;
import java.net.URL;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Optional;

//AI使用

public class Main extends Application {

    @Override
    public void start(Stage stage) throws Exception {
        WebView web = new WebView();
        WebEngine engine = web.getEngine();

        URL location = Main.class
            .getProtectionDomain()
            .getCodeSource()
            .getLocation();

        Path jarPath = Paths.get(location.toURI());
        Path appDir = jarPath.getParent();
        Path baseDir = appDir.resolve("src");
        Path html = baseDir.resolve("index.html");

        if (!html.toFile().exists()) {
            throw new RuntimeException("index.html not found: " + html);
        }

        engine.setOnAlert(event -> {
            Alert alert = new Alert(Alert.AlertType.INFORMATION);
            alert.initOwner(stage);
            alert.setTitle(stage.getTitle());
            alert.setHeaderText(null);
            alert.setGraphic(null);
            alert.setContentText(event.getData());
            Button okButton = (Button) alert.getDialogPane().lookupButton(ButtonType.OK);
            if (okButton != null) {
                okButton.setDefaultButton(false);
            }
            alert.showAndWait();
        });

        engine.setConfirmHandler(message -> {
            Alert confirm = new Alert(Alert.AlertType.CONFIRMATION);
            confirm.initOwner(stage);
            confirm.setTitle(stage.getTitle());
            confirm.setHeaderText(null);
            confirm.setGraphic(null);
            confirm.setContentText(message);
            Button okButton = (Button) confirm.getDialogPane().lookupButton(ButtonType.OK);
            if (okButton != null) {
                okButton.setDefaultButton(false);
            }
            Optional<ButtonType> result = confirm.showAndWait();
            return result.isPresent() && result.get() == ButtonType.OK;
        });

        engine.setPromptHandler(data -> {
            TextInputDialog dialog = new TextInputDialog(data.getDefaultValue());
            dialog.initOwner(stage);
            dialog.setTitle(stage.getTitle());
            dialog.setHeaderText(null);
            dialog.setGraphic(null);
            dialog.setContentText(data.getMessage());
            Button okButton = (Button) dialog.getDialogPane().lookupButton(ButtonType.OK);
            if (okButton != null) {
                okButton.setDefaultButton(false);
            }
            Optional<String> result = dialog.showAndWait();
            return result.orElse(null);
        });

        engine.getLoadWorker().stateProperty().addListener((obs, oldState, newState) -> {
            System.out.println("HTML Load: " + newState);

            if (newState == Worker.State.SUCCEEDED) {
                Object titleObj = engine.executeScript("document.title");
                System.out.println("JS document.title: " + titleObj);
                if (titleObj != null && !titleObj.toString().isBlank()) {
                    stage.setTitle(titleObj.toString().trim());
                }

                Object hrefAttrObj = engine.executeScript(
                    "(function() {" +
                    "  const link = document.querySelector(\"link[rel~='icon']\");" +
                    "  if (link) return link.getAttribute('href') || link.href || '';" +
                    "  const img = document.querySelector(\"img[rel~='icon']\");" +
                    "  if (img) return img.getAttribute('src') || img.src || '';" +
                    "  return '';" +
                    "})()"
                );

                System.out.println("JS icon raw: " + hrefAttrObj);

                if (hrefAttrObj != null && !hrefAttrObj.toString().isBlank()) {
                    String resolvedUrl = resolveIconUrl(html.toUri(), hrefAttrObj.toString().trim());
                    System.out.println("Resolved icon URL: " + resolvedUrl);

                    if (resolvedUrl != null) {
                        Image iconImage = new Image(resolvedUrl, false);
                        if (iconImage.isError()) {
                            Throwable ex = iconImage.getException();
                            System.out.println("Icon load error: " + (ex != null ? ex.getMessage() : "unknown"));
                        } else {
                            stage.getIcons().setAll(iconImage);
                            System.out.println("Icon applied! width=" + iconImage.getWidth() + ", height=" + iconImage.getHeight());
                        }
                    }
                }
            } else if (newState == Worker.State.FAILED) {
                System.out.println(engine.getLoadWorker().getException());
            }
        });

        engine.setOnError(event -> {
            System.out.println("WebView Error: " + event.getMessage());
        });

        stage.setTitle("HTML Viewer");
        engine.load(html.toUri().toString());

        stage.setScene(new Scene(web));
        stage.setMaximized(true);
        stage.show();
    }

    private String resolveIconUrl(URI baseHtmlUri, String rawIcon) {
        try {
            URI iconUri = URI.create(rawIcon);
            if (iconUri.isAbsolute()) {
                return iconUri.toString();
            }
            return baseHtmlUri.resolve(iconUri).toString();
        } catch (IllegalArgumentException e) {
            System.out.println("Invalid icon path in HTML: " + rawIcon);
            return null;
        }
    }

    public static void main(String[] args) {
        launch(args);
    }
}